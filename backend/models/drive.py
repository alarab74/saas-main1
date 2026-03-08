"""
Google Drive settings model
"""
from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional, List


class DriveSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    company_id: str
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_uri: str = "https://oauth2.googleapis.com/token"
    client_id: Optional[str] = None
    client_secret: Optional[str] = None
    scopes: Optional[List[str]] = None
    expiry: Optional[str] = None
    root_folder_id: Optional[str] = None
    workers_folder_id: Optional[str] = None
    connected_by: Optional[str] = None
    connected_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
