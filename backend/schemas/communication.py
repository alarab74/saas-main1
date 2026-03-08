"""
Communication schemas
"""
from pydantic import BaseModel
from typing import Optional


class MessageCreate(BaseModel):
    receiver_id: str
    subject: str
    content: str


class NoteCreate(BaseModel):
    project_id: Optional[str] = None
    title: str
    content: str
