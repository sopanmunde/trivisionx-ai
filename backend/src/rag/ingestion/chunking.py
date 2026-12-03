"""Intelligent chunking strategies for document ingestion."""

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

from core.config import settings
from core.logger import get_logger

logger = get_logger(__name__)


def recursive_chunk(
    documents: list[Document],
    chunk_size: int | None = None,
    chunk_overlap: int | None = None,
) -> list[Document]:
    """
    Recursively split documents using character-level boundaries.
    Preserves metadata from source documents.
    """
    chunk_size = settings.CHUNK_SIZE if chunk_size is None else chunk_size
    chunk_overlap = settings.CHUNK_OVERLAP if chunk_overlap is None else chunk_overlap

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        length_function=len,
        separators=["\n\n", "\n", ". ", " ", ""],
    )

    chunks = splitter.split_documents(documents)
    logger.info(f"Chunked {len(documents)} doc(s) → {len(chunks)} chunks "
                f"(size={chunk_size}, overlap={chunk_overlap})")
    return chunks


def semantic_chunk(
    documents: list[Document],
    chunk_size: int | None = None,
    chunk_overlap: int | None = None,
) -> list[Document]:
    """
    Semantic-aware chunking: splits on paragraph/section boundaries first,
    then falls back to recursive splitting for large sections.
    """
    chunk_size = settings.CHUNK_SIZE if chunk_size is None else chunk_size
    chunk_overlap = settings.CHUNK_OVERLAP if chunk_overlap is None else chunk_overlap

    paragraph_splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size * 3,
        chunk_overlap=0,
        separators=["\n\n\n", "\n\n"],
    )
    fine_splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n", ". ", " ", ""],
    )

    paragraphs = paragraph_splitter.split_documents(documents)
    chunks = fine_splitter.split_documents(paragraphs)

    logger.info(f"Semantic chunked {len(documents)} doc(s) → "
                f"{len(paragraphs)} paragraphs → {len(chunks)} final chunks")
    return chunks
