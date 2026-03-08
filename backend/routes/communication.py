"""
Communication routes - Messages, Notifications, Notes
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from datetime import datetime, timezone

from core.database import db
from core.security import get_current_user
from models.user import User
from models.communication import Message, Notification, Note
from schemas.communication import MessageCreate, NoteCreate
from services.activity_service import create_notification

router = APIRouter(tags=["Communication"])


# Messages Routes
@router.get("/messages", response_model=List[Message])
async def get_messages(current_user: User = Depends(get_current_user)):
    """Get all messages for current user"""
    messages = await db.messages.find(
        {
            "company_id": current_user.company_id,
            "$or": [{"sender_id": current_user.id}, {"receiver_id": current_user.id}]
        },
        {"_id": 0}
    ).sort("created_at", -1).to_list(1000)
    
    for message in messages:
        if isinstance(message.get('created_at'), str):
            message['created_at'] = datetime.fromisoformat(message['created_at'])
    
    return messages


@router.post("/messages", response_model=Message)
async def send_message(message_data: MessageCreate, current_user: User = Depends(get_current_user)):
    """Send a message"""
    message = Message(**message_data.model_dump(), sender_id=current_user.id, company_id=current_user.company_id)
    doc = message.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.messages.insert_one(doc)
    await create_notification(message.receiver_id, current_user.company_id, "رسالة جديدة", f"لديك رسالة جديدة من {current_user.full_name}")
    
    return message


@router.put("/messages/{message_id}/read")
async def mark_message_read(message_id: str, current_user: User = Depends(get_current_user)):
    """Mark a message as read"""
    await db.messages.update_one({"id": message_id, "company_id": current_user.company_id}, {"$set": {"read": True}})
    return {"message": "تم تحديث الرسالة"}


# Notifications Routes
@router.get("/notifications", response_model=List[Notification])
async def get_notifications(current_user: User = Depends(get_current_user)):
    """Get all notifications for current user"""
    notifications = await db.notifications.find(
        {"user_id": current_user.id, "company_id": current_user.company_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(1000)
    
    for notification in notifications:
        if isinstance(notification.get('created_at'), str):
            notification['created_at'] = datetime.fromisoformat(notification['created_at'])
    
    return notifications


@router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: User = Depends(get_current_user)):
    """Mark a notification as read"""
    await db.notifications.update_one({"id": notification_id, "company_id": current_user.company_id}, {"$set": {"read": True}})
    return {"message": "تم تحديث الإشعار"}


@router.put("/notifications/read-all")
async def mark_all_notifications_read(current_user: User = Depends(get_current_user)):
    """Mark all notifications as read"""
    await db.notifications.update_many({"user_id": current_user.id, "company_id": current_user.company_id}, {"$set": {"read": True}})
    return {"message": "تم تحديث جميع الإشعارات"}


# Notes Routes
@router.get("/notes", response_model=List[Note])
async def get_notes(project_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
    """Get all notes for current user"""
    query = {"user_id": current_user.id, "company_id": current_user.company_id}
    if project_id:
        query["project_id"] = project_id
    
    notes = await db.notes.find(query, {"_id": 0}).sort("updated_at", -1).to_list(1000)
    
    for note in notes:
        if isinstance(note.get('created_at'), str):
            note['created_at'] = datetime.fromisoformat(note['created_at'])
        if isinstance(note.get('updated_at'), str):
            note['updated_at'] = datetime.fromisoformat(note['updated_at'])
    
    return notes


@router.post("/notes", response_model=Note)
async def create_note(note_data: NoteCreate, current_user: User = Depends(get_current_user)):
    """Create a new note"""
    note = Note(**note_data.model_dump(), user_id=current_user.id, company_id=current_user.company_id)
    doc = note.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.notes.insert_one(doc)
    
    return note


@router.put("/notes/{note_id}", response_model=Note)
async def update_note(note_id: str, note_data: NoteCreate, current_user: User = Depends(get_current_user)):
    """Update a note"""
    update_dict = note_data.model_dump()
    update_dict['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.notes.update_one({"id": note_id, "user_id": current_user.id, "company_id": current_user.company_id}, {"$set": update_dict})
    
    note = await db.notes.find_one({"id": note_id}, {"_id": 0})
    if isinstance(note.get('created_at'), str):
        note['created_at'] = datetime.fromisoformat(note['created_at'])
    if isinstance(note.get('updated_at'), str):
        note['updated_at'] = datetime.fromisoformat(note['updated_at'])
    
    return Note(**note)


@router.delete("/notes/{note_id}")
async def delete_note(note_id: str, current_user: User = Depends(get_current_user)):
    """Delete a note"""
    await db.notes.delete_one({"id": note_id, "user_id": current_user.id, "company_id": current_user.company_id})
    return {"message": "تم حذف الملاحظة بنجاح"}
