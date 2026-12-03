
from pydantic import BaseModel, Field


class ConversationCreate(BaseModel):
    title: str = Field("New Chat", min_length=1, max_length=200)
    folder: str | None = Field("Work Projects", max_length=100)
    pinned: bool = False


class ConversationUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=200)
    folder: str | None = Field(None, max_length=100)
    pinned: bool | None = None
