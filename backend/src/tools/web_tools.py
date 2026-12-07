"""
src/tools/web_tools.py — Web Search & Scraper Tools
=====================================================
Provides LangChain @tool functions for:
  1. web_search        — queries live web via Tavily/SerpAPI/Brave (user-key aware)
  2. fetch_webpage_content — fetches full markdown content from a URL via Jina Reader or Firecrawl
"""
import asyncio
import ipaddress
import socket
import urllib.parse

import httpx
from langchain_core.tools import tool

from core.config import settings
from core.logger import get_logger

logger = get_logger(__name__)


async def validate_public_url(url: str) -> tuple[bool, str]:
    """Validate scheme and ensure resolved IPs are public (SSRF protection)."""
    try:
        parsed = urllib.parse.urlparse(url)
    except Exception:
        return False, "Malformed URL"
    if parsed.username is not None or parsed.password is not None:
        return False, "Blocked URL containing embedded credentials"
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        return False, "URL must use http:// or https:// with a valid hostname"

    host = parsed.hostname.lower().strip(".")
    if host in {"localhost", "metadata.google.internal", "169.254.169.254"} or host.endswith(
        (".local", ".internal", ".localhost")
    ):
        return False, f"Blocked local/internal host '{host}'"

    def _resolve() -> list[str]:
        infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80), proto=socket.IPPROTO_TCP)
        return [info[4][0] for info in infos]

    try:
        ips = await asyncio.to_thread(_resolve)
    except socket.gaierror:
        return False, f"Could not resolve hostname '{host}'"

    if not ips:
        return False, f"Could not resolve hostname '{host}'"

    for ip_str in ips:
        try:
            ip = ipaddress.ip_address(ip_str)
            if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped:
                ip = ip.ipv4_mapped
            if (
                not ip.is_global
                or ip.is_private
                or ip.is_loopback
                or ip.is_link_local
                or ip.is_multicast
                or ip.is_reserved
                or ip.is_unspecified
            ):
                return False, "Blocked non-public IP address"
        except ValueError:
            return False, "Invalid resolved IP address"

    return True, ""


# ---------------------------------------------------------------------------
# 1. web_search
# ---------------------------------------------------------------------------

@tool
async def web_search(query: str, max_results: int = 5) -> str:
    """
    Search the live web for up-to-date information on any topic.

    Use this tool when:
    - The user asks about current events, news, or recent data
    - You need factual information that may not be in the knowledge base
    - The query requires real-time data (prices, stats, company info, etc.)

    Args:
        query: The search query string to look up on the web.
        max_results: Maximum number of results to return (default: 5, max: 10).

    Returns:
        Formatted string of search results with titles, URLs, and snippets.
    """
    max_results = min(max_results, 10)
    logger.info(f"[web_search] query='{query[:80]}', max_results={max_results}")

    # Resolve API keys from settings
    tavily_key = getattr(settings, "TAVILY_API_KEY", "")
    serpapi_key = getattr(settings, "SERPAPI_API_KEY", "")
    brave_key = getattr(settings, "BRAVE_API_KEY", "")

    results = []

    if tavily_key:
        results = await _search_tavily(query, tavily_key, max_results)
    elif serpapi_key:
        results = await _search_serpapi(query, serpapi_key, max_results)
    elif brave_key:
        results = await _search_brave(query, brave_key, max_results)

    if not results:
        logger.warning("[web_search] No search API configured or no results returned")
        return f"No web search results found for: {query}\n(Tip: Configure TAVILY_API_KEY, SERPAPI_API_KEY, or BRAVE_API_KEY in your .env)"

    # Format output
    lines = [f"Web Search Results for: '{query}'\n{'='*60}"]
    for i, r in enumerate(results, 1):
        title = r.get("title", "Untitled")
        url = r.get("url", "")
        snippet = r.get("content", "")[:300]
        lines.append(f"\n[{i}] {title}\nURL: {url}\nSummary: {snippet}")

    logger.info(f"[web_search] Returning {len(results)} results")
    return "\n".join(lines)


async def _search_tavily(query: str, api_key: str, max_results: int) -> list:
    url = "https://api.tavily.com/search"
    payload = {
        "api_key": api_key,
        "query": query,
        "search_depth": "smart",
        "include_answer": False,
        "max_results": max_results,
    }
    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            res = await client.post(url, json=payload)
            if res.status_code == 200:
                return res.json().get("results", [])
            logger.warning(f"[web_search] Tavily error {res.status_code}")
        except Exception as e:
            logger.warning(f"[web_search] Tavily exception: {e}")
    return []


async def _search_serpapi(query: str, api_key: str, max_results: int) -> list:
    url = "https://serpapi.com/search"
    params = {"q": query, "api_key": api_key, "engine": "google", "num": max_results}
    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            res = await client.get(url, params=params)
            if res.status_code == 200:
                items = res.json().get("organic_results", [])
                return [{"title": i.get("title", ""), "url": i.get("link", ""), "content": i.get("snippet", "")} for i in items]
            logger.warning(f"[web_search] SerpAPI error {res.status_code}")
        except Exception as e:
            logger.warning(f"[web_search] SerpAPI exception: {e}")
    return []


async def _search_brave(query: str, api_key: str, max_results: int) -> list:
    url = "https://api.search.brave.com/res/v1/web/search"
    headers = {"Accept": "application/json", "X-Subscription-Token": api_key}
    params = {"q": query, "count": max_results}
    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            res = await client.get(url, headers=headers, params=params)
            if res.status_code == 200:
                items = res.json().get("web", {}).get("results", [])
                return [{"title": i.get("title", ""), "url": i.get("url", ""), "content": i.get("description", "")} for i in items]
            logger.warning(f"[web_search] Brave error {res.status_code}")
        except Exception as e:
            logger.warning(f"[web_search] Brave exception: {e}")
    return []


# ---------------------------------------------------------------------------
# 2. fetch_webpage_content
# ---------------------------------------------------------------------------

@tool
async def fetch_webpage_content(url: str) -> str:
    """
    Fetch the full readable text content of a webpage as clean markdown.

    Use this tool when:
    - A web search returned a URL that seems highly relevant
    - You need the complete article, documentation page, or blog post content
    - You want to deeply analyze a specific webpage beyond a search snippet

    Args:
        url: The full URL of the webpage to fetch (must start with http:// or https://).

    Returns:
        The webpage content converted to clean markdown text (up to 8000 characters).
    """
    if not url.startswith(("http://", "https://")):
        return f"Error: Invalid URL '{url}'. Must start with http:// or https://"

    ok, reason = await validate_public_url(url)
    if not ok:
        logger.warning(f"[fetch_webpage_content] SSRF blocked: {url} ({reason})")
        return f"Blocked: {reason}"

    logger.info(f"[fetch_webpage_content] Fetching: {url}")

    # 1. Try Firecrawl if API key is configured
    firecrawl_key = getattr(settings, "FIRECRAWL_API_KEY", "")
    if firecrawl_key:
        content = await _fetch_via_firecrawl(url, firecrawl_key)
        if content:
            return _truncate(content, 8000)

    # 2. Fallback: Jina Reader (free, no key required)
    content = await _fetch_via_jina(url)
    if content:
        return _truncate(content, 8000)

    # 3. Last resort: raw httpx fetch
    content = await _fetch_raw(url)
    if content:
        return _truncate(content, 8000)

    return f"Failed to fetch content from: {url}"


async def _fetch_via_firecrawl(url: str, api_key: str) -> str | None:
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            res = await client.post(
                "https://api.firecrawl.dev/v1/scrape",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={"url": url, "formats": ["markdown"]},
            )
            if res.status_code == 200:
                data = res.json()
                return data.get("data", {}).get("markdown", "")
    except Exception as e:
        logger.warning(f"[fetch_webpage_content] Firecrawl error: {e}")
    return None


async def _safe_get_with_redirects(
    url: str,
    *,
    headers: dict[str, str],
    timeout: float = 15.0,
    max_redirects: int = 3,
    max_bytes: int = 2_000_000,
) -> httpx.Response | None:
    """GET a URL with explicit hop-by-hop SSRF re-validation on redirects."""
    current = url
    async with httpx.AsyncClient(timeout=timeout, follow_redirects=False) as client:
        for _ in range(max_redirects + 1):
            ok, reason = await validate_public_url(current)
            if not ok:
                logger.warning(f"[web_tools] Blocked redirect/fetch target: {current} ({reason})")
                return None
            res = await client.get(current, headers=headers)
            if res.status_code in (301, 302, 303, 307, 308):
                location = res.headers.get("location")
                if not location:
                    return None
                current = urllib.parse.urljoin(current, location)
                continue
            if len(res.content) > max_bytes:
                logger.warning(f"[web_tools] Response exceeded {max_bytes} bytes for {current}")
                return None
            return res
    logger.warning(f"[web_tools] Exceeded max redirects ({max_redirects}) for {url}")
    return None


async def _fetch_via_jina(url: str) -> str | None:
    """Uses Jina Reader API — free, no key required."""
    jina_url = f"https://r.jina.ai/{url}"
    headers = {"Accept": "text/plain"}
    jina_key = getattr(settings, "JINA_API_KEY", "")
    if jina_key:
        headers["Authorization"] = f"Bearer {jina_key}"
    try:
        res = await _safe_get_with_redirects(jina_url, headers=headers, timeout=20.0)
        if res is not None and res.status_code == 200:
            return res.text
    except Exception as e:
        logger.warning(f"[fetch_webpage_content] Jina error: {e}")
    return None


async def _fetch_raw(url: str) -> str | None:
    """Raw HTTP fallback — returns plain HTML stripped to text."""
    try:
        res = await _safe_get_with_redirects(
            url, headers={"User-Agent": "Mozilla/5.0"}, timeout=15.0
        )
        if res is not None and res.status_code == 200:
            import re
            text = re.sub(r"<[^>]+>", " ", res.text)
            text = re.sub(r"\s+", " ", text).strip()
            return text
    except Exception as e:
        logger.warning(f"[fetch_webpage_content] Raw fetch error: {e}")
    return None


def _truncate(content: str, max_chars: int) -> str:
    if len(content) > max_chars:
        return content[:max_chars] + f"\n\n[Content truncated at {max_chars} chars]"
    return content
