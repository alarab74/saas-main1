"""
Google Drive service
"""
import os
import tempfile
from datetime import datetime, timezone
from typing import Optional

from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request as GoogleRequest

from core.database import db
from core.config import GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET


async def get_drive_service(company_id: str):
    """Get Google Drive service for a company"""
    settings = await db.drive_settings.find_one({"company_id": company_id})
    if not settings:
        return None
    
    creds = Credentials(
        token=settings["access_token"],
        refresh_token=settings.get("refresh_token"),
        token_uri=settings["token_uri"],
        client_id=settings["client_id"],
        client_secret=settings["client_secret"],
        scopes=settings["scopes"]
    )
    
    # Auto-refresh if expired
    if creds.expired and creds.refresh_token:
        creds.refresh(GoogleRequest())
        await db.drive_settings.update_one(
            {"company_id": company_id},
            {"$set": {
                "access_token": creds.token,
                "expiry": creds.expiry.isoformat() if creds.expiry else None,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    return build('drive', 'v3', credentials=creds)


async def upload_file_to_drive(service, file_content: bytes, filename: str, folder_id: str, content_type: str):
    """Upload a file to Google Drive"""
    with tempfile.NamedTemporaryFile(delete=False) as temp_file:
        temp_file.write(file_content)
        temp_file_path = temp_file.name
    
    try:
        file_metadata = {
            'name': filename,
            'parents': [folder_id]
        }
        
        media = MediaFileUpload(temp_file_path, mimetype=content_type)
        uploaded_file = service.files().create(
            body=file_metadata,
            media_body=media,
            fields='id, webViewLink'
        ).execute()
        
        return uploaded_file
    finally:
        os.unlink(temp_file_path)


async def create_drive_folder(service, name: str, parent_folder_id: Optional[str] = None):
    """Create a folder in Google Drive"""
    folder_metadata = {
        'name': name,
        'mimeType': 'application/vnd.google-apps.folder'
    }
    if parent_folder_id:
        folder_metadata['parents'] = [parent_folder_id]
    
    folder = service.files().create(body=folder_metadata, fields='id').execute()
    return folder.get('id')


async def delete_drive_file(service, file_id: str):
    """Delete a file from Google Drive"""
    try:
        service.files().delete(fileId=file_id).execute()
        return True
    except:
        return False
