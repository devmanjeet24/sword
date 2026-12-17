from datetime import datetime

from pydantic import BaseModel, ConfigDict


# NOTE: no "role" field here on purpose - clients can never choose their role.
class UserCreate(BaseModel):
    email: str
    password: str


class UserLogin(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    role: str
    is_active: bool
    created_at: datetime
