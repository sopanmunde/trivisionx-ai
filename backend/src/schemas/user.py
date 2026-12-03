import re
from typing import Any

from bson import ObjectId
from pydantic import (
    BaseModel,
    EmailStr,
    Field,
    GetCoreSchemaHandler,
    field_validator,
    model_validator,
)
from pydantic_core import core_schema

PASSWORD_MIN_LENGTH = 8
PASSWORD_MAX_LENGTH = 128
PASSWORD_RULES = [
    (r"[A-Z]", "at least one uppercase letter (A-Z)"),
    (r"[a-z]", "at least one lowercase letter (a-z)"),
    (r"[0-9]", "at least one number (0-9)"),
    (r"[!@#$%^&*(),.?\":{}|<>_\-+=/\\[\]~`';]", "at least one special character (!@#$%^&*…)"),
]


def validate_password_strength(password: str) -> str:
    """Raise ValueError with a descriptive message if password is too weak."""
    errors = []
    if len(password) < PASSWORD_MIN_LENGTH:
        errors.append(f"minimum {PASSWORD_MIN_LENGTH} characters")
    if len(password) > PASSWORD_MAX_LENGTH:
        errors.append(f"maximum {PASSWORD_MAX_LENGTH} characters")
    for pattern, label in PASSWORD_RULES:
        if not re.search(pattern, password):
            errors.append(label)
    if errors:
        raise ValueError("Password must contain: " + ", ".join(errors) + ".")
    return password


class PyObjectId(str):
    __slots__ = ()

    @classmethod
    def __get_pydantic_core_schema__(
        cls, _source_type: Any, _handler: GetCoreSchemaHandler
    ) -> core_schema.CoreSchema:
        return core_schema.no_info_after_validator_function(
            cls.validate,
            core_schema.union_schema([
                core_schema.is_instance_schema(ObjectId),
                core_schema.str_schema(),
            ]),
        )

    @classmethod
    def validate(cls, v: Any) -> str:
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return str(v)


class UserCreate(BaseModel):
    email: EmailStr
    username: str = Field(..., min_length=1, max_length=64)
    first_name: str = Field("", max_length=64)
    last_name: str = Field("", max_length=64)
    password: str
    confirm_password: str

    @field_validator("email")
    @classmethod
    def normalize_email_field(cls, v: EmailStr) -> str:
        return str(v).strip().lower()

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        return validate_password_strength(v)

    @model_validator(mode="after")
    def check_passwords_match(self):
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=256)

    @field_validator("email")
    @classmethod
    def normalize_email_field(cls, v: EmailStr) -> str:
        return str(v).strip().lower()


_SAFE_RASTER_DATA_URI_RE = re.compile(
    r"^data:image/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$"
)


class UserUpdate(BaseModel):
    first_name: str | None = Field(None, max_length=64)
    last_name: str | None = Field(None, max_length=64)
    username: str | None = Field(None, min_length=1, max_length=64)
    bio: str | None = Field(None, max_length=500)
    timezone: str | None = Field(None, max_length=64)
    avatar_url: str | None = Field(None, max_length=350_000)

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar_url(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if cleaned == "":
            return ""
        if cleaned.startswith(("https://", "http://")):
            if len(cleaned) > 2048:
                raise ValueError("Avatar URL is too long")
            return cleaned
        compact_data_uri = re.sub(r"\s+", "", cleaned)
        if _SAFE_RASTER_DATA_URI_RE.match(compact_data_uri):
            return compact_data_uri
        raise ValueError(
            "Avatar must be an http(s) URL or a base64 png/jpeg/webp/gif data URL"
        )


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: str | None = None
