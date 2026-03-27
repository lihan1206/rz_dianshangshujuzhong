from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class LoginBody(BaseModel):
    username: str = Field(min_length=3, max_length=40)
    password: str = Field(min_length=6, max_length=40)


class UserBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    full_name: str
    role: str
    store_code: str | None
    created_at: datetime


class TokenPayload(BaseModel):
    access_token: str
    token_type: str
    user: UserBrief

