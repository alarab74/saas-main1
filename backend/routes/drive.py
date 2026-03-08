"""
Google Drive integration routes
"""
from fastapi import APIRouter, HTTPException, Depends, Query
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from datetime import datetime, timezone
import os

from google_auth_oauthlib.flow import Flow
from googleapiclient.discovery import build

from core.database import db
from core.security import get_current_user
from core.config import GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_DRIVE_REDIRECT_URI, FRONTEND_URL
from models.user import User, UserRole

router = APIRouter(tags=["Google Drive"])


class DriveSettingsInput(BaseModel):
    folder_url: str
    folder_id: str


@router.get("/drive/settings")
async def get_drive_settings(current_user: User = Depends(get_current_user)):
    """Get Google Drive settings for company"""
    settings = await db.drive_simple_settings.find_one(
        {"company_id": current_user.company_id}, 
        {"_id": 0}
    )
    
    if not settings:
        return {"folder_url": "", "folder_id": "", "connected": False}
    
    return {
        "folder_url": settings.get("folder_url", ""),
        "folder_id": settings.get("folder_id", ""),
        "connected": True,
        "connected_at": settings.get("connected_at")
    }


@router.post("/drive/settings")
async def save_drive_settings(data: DriveSettingsInput, current_user: User = Depends(get_current_user)):
    """Save Google Drive link"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="فقط المدير العام يمكنه ربط Google Drive")
    
    await db.drive_simple_settings.update_one(
        {"company_id": current_user.company_id},
        {"$set": {
            "company_id": current_user.company_id,
            "folder_url": data.folder_url,
            "folder_id": data.folder_id,
            "connected_by": current_user.id,
            "connected_at": datetime.now(timezone.utc).isoformat()
        }},
        upsert=True
    )
    
    return {"message": "تم ربط Google Drive بنجاح"}


@router.delete("/drive/settings")
async def delete_drive_settings(current_user: User = Depends(get_current_user)):
    """Disconnect Google Drive"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="فقط المدير العام يمكنه إلغاء الربط")
    
    await db.drive_simple_settings.delete_one({"company_id": current_user.company_id})
    
    return {"message": "تم إلغاء الربط"}


@router.get("/drive/status")
async def get_drive_status(current_user: User = Depends(get_current_user)):
    """Check Google Drive connection status"""
    simple_settings = await db.drive_simple_settings.find_one(
        {"company_id": current_user.company_id}, 
        {"_id": 0}
    )
    
    if simple_settings:
        return {
            "connected": True,
            "folder_url": simple_settings.get("folder_url"),
            "folder_id": simple_settings.get("folder_id"),
            "connected_at": simple_settings.get("connected_at")
        }
    
    oauth_settings = await db.drive_settings.find_one(
        {"company_id": current_user.company_id}, 
        {"_id": 0, "access_token": 0, "refresh_token": 0, "client_secret": 0}
    )
    
    if oauth_settings and oauth_settings.get("root_folder_id"):
        return {
            "connected": True,
            "root_folder_id": oauth_settings.get("root_folder_id"),
            "workers_folder_id": oauth_settings.get("workers_folder_id"),
            "connected_at": oauth_settings.get("connected_at")
        }
    
    return {"connected": False}


@router.get("/oauth/drive/callback")
async def drive_callback(code: str = Query(...), state: str = Query(...)):
    """Handle Google Drive OAuth callback"""
    try:
        parts = state.split("|")
        if len(parts) != 2:
            raise HTTPException(status_code=400, detail="حالة غير صالحة")
        
        company_id, user_id = parts
        
        redirect_uri = GOOGLE_DRIVE_REDIRECT_URI
        client_id = GOOGLE_CLIENT_ID
        client_secret = GOOGLE_CLIENT_SECRET
        
        flow = Flow.from_client_config(
            {
                "web": {
                    "client_id": client_id,
                    "client_secret": client_secret,
                    "auth_uri": "https://accounts.google.com/o/oauth2/auth",
                    "token_uri": "https://oauth2.googleapis.com/token",
                    "redirect_uris": [redirect_uri]
                }
            },
            scopes=None,
            redirect_uri=redirect_uri
        )
        
        flow.fetch_token(code=code)
        credentials = flow.credentials
        
        service = build('drive', 'v3', credentials=credentials)
        
        company = await db.companies.find_one({"id": company_id}, {"_id": 0, "company_name": 1})
        company_name = company.get('company_name', 'شركة') if company else 'شركة'
        
        folder_metadata = {
            'name': f'نظام إدارة المشاريع - {company_name}',
            'mimeType': 'application/vnd.google-apps.folder'
        }
        main_folder = service.files().create(body=folder_metadata, fields='id').execute()
        main_folder_id = main_folder.get('id')
        
        workers_folder_metadata = {
            'name': 'ملفات العمال',
            'mimeType': 'application/vnd.google-apps.folder',
            'parents': [main_folder_id]
        }
        workers_folder = service.files().create(body=workers_folder_metadata, fields='id').execute()
        workers_folder_id = workers_folder.get('id')
        
        await db.drive_settings.update_one(
            {"company_id": company_id},
            {"$set": {
                "company_id": company_id,
                "access_token": credentials.token,
                "refresh_token": credentials.refresh_token,
                "token_uri": credentials.token_uri,
                "client_id": credentials.client_id,
                "client_secret": credentials.client_secret,
                "scopes": credentials.scopes,
                "expiry": credentials.expiry.isoformat() if credentials.expiry else None,
                "root_folder_id": main_folder_id,
                "workers_folder_id": workers_folder_id,
                "connected_by": user_id,
                "connected_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            }},
            upsert=True
        )
        
        frontend_url = FRONTEND_URL or "https://tenant-saas-4.preview.emergentagent.com"
        return RedirectResponse(url=f"{frontend_url}/settings?drive_connected=true")
    
    except Exception as e:
        frontend_url = FRONTEND_URL or "https://tenant-saas-4.preview.emergentagent.com"
        return RedirectResponse(url=f"{frontend_url}/settings?drive_error={str(e)}")
