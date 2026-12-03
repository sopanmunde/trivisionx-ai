"""Integrations routes — API endpoints to manage user integration configurations."""
from typing import Any

from fastapi import APIRouter, Depends, Request

from core.constants import RATE_LIMIT_DEFAULT
from core.limiter import limiter
from core.logger import get_logger
from core.security import get_current_user
from database.mongodb.repositories.integrations_repository import (
    get_integrations,
    update_integrations,
)

router = APIRouter()
logger = get_logger(__name__)


@router.get("", response_model=dict[str, Any])
@limiter.limit(RATE_LIMIT_DEFAULT)
async def list_integrations(request: Request, current_user=Depends(get_current_user)):
    """Retrieve all integration settings for the current user."""
    user_id = str(current_user["_id"])
    return await get_integrations(user_id)


@router.put("", response_model=dict[str, Any])
@limiter.limit(RATE_LIMIT_DEFAULT)
async def modify_integrations(
    request: Request,
    data: dict[str, Any],
    current_user=Depends(get_current_user),
):
    """Update user integration settings."""
    user_id = str(current_user["_id"])
    return await update_integrations(user_id, data)
