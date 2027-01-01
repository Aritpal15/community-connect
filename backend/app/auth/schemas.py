"""Pydantic v2 schemas for authentication and user profiles."""

from __future__ import annotations

import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

INDIAN_STATES = {
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Delhi",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jammu and Kashmir",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Ladakh",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Puducherry",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
}


class SignupRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    role: Literal["volunteer", "organizer"] = "volunteer"
    city: str = Field(min_length=2, max_length=80)
    state: str = Field(min_length=2, max_length=80)
    organization_name: str = Field(default="", max_length=120)
    # Lightweight honeypot field — must stay empty for real users
    website: str = Field(default="", max_length=200)

    @field_validator("full_name", "city", "state", "organization_name", "website", mode="before")
    @classmethod
    def _strip_profile_fields(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email", mode="before")
    @classmethod
    def _strip_email(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def _normalize_email(cls, value: EmailStr) -> str:
        return str(value).lower()

    @field_validator("password")
    @classmethod
    def _validate_password_strength(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be 72 bytes or fewer.")
        if not re.search(r"[A-Za-z]", value) or not re.search(r"\d", value):
            raise ValueError("Password must include at least one letter and one number.")
        return value

    @field_validator("state")
    @classmethod
    def _validate_state(cls, value: str) -> str:
        if value not in INDIAN_STATES:
            raise ValueError("Please choose a valid Indian state or union territory.")
        return value

    @model_validator(mode="after")
    def _require_org_name(self) -> "SignupRequest":
        if self.role == "organizer" and len(self.organization_name.strip()) < 2:
            raise ValueError("Organization name is required for organizer accounts.")
        return self


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailStr
    password: str = Field(min_length=1, max_length=72)
    website: str = Field(default="", max_length=200)

    @field_validator("email", "website", mode="before")
    @classmethod
    def _strip_login_non_password_fields(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value

    @field_validator("email")
    @classmethod
    def _normalize_email(cls, value: EmailStr) -> str:
        return str(value).lower()

    @field_validator("password")
    @classmethod
    def _validate_login_password_bytes(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must be 72 bytes or fewer.")
        return value


class UpdateProfileRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    full_name: str | None = Field(default=None, min_length=2, max_length=100)
    city: str | None = Field(default=None, min_length=2, max_length=80)
    state: str | None = Field(default=None, min_length=2, max_length=80)
    organization_name: str | None = Field(default=None, max_length=120)

    @field_validator("state")
    @classmethod
    def _validate_state(cls, value: str | None) -> str | None:
        if value is not None and value not in INDIAN_STATES:
            raise ValueError("Please choose a valid Indian state or union territory.")
        return value


class UserResponse(BaseModel):
    user_id: str
    email: str
    full_name: str
    role: Literal["volunteer", "organizer", "admin"]
    city: str
    state: str
    organization_name: str
    organizer_status: Literal["not_applicable", "pending", "verified", "rejected"]
    is_active: bool
    created_at: str
    updated_at: str


class MessageResponse(BaseModel):
    message: str
