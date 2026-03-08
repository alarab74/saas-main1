"""
Authentication schemas
"""
from pydantic import BaseModel, EmailStr
from typing import Optional
from models.user import User


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserCreateWithCode(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    company_name: str
    activation_code: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User
