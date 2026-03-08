"""
User management routes
"""
from fastapi import APIRouter, HTTPException, Depends
from typing import List
from datetime import datetime

from core.database import db
from core.security import get_password_hash, get_current_user
from models.user import User, UserRole
from schemas.user import ChangePasswordRequest
from services.activity_service import log_activity, log_employee_activity

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=List[User])
async def get_users(current_user: User = Depends(get_current_user)):
    """Get all users (general manager only)"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية للوصول")
    
    users = await db.users.find({"company_id": current_user.company_id}, {"_id": 0, "password": 0}).to_list(1000)
    
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return users


@router.get("/list", response_model=List[User])
async def get_users_list(current_user: User = Depends(get_current_user)):
    """Get users list for messaging (all users)"""
    users = await db.users.find({"company_id": current_user.company_id}, {"_id": 0, "password": 0}).to_list(1000)
    
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return users


@router.put("/{user_id}/role")
async def update_user_role(user_id: str, role: str, current_user: User = Depends(get_current_user)):
    """Update user role"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية للوصول")
    
    await db.users.update_one({"id": user_id, "company_id": current_user.company_id}, {"$set": {"role": role}})
    await log_activity(None, current_user.id, current_user.company_id, "update_user_role", f"تم تحديث صلاحيات المستخدم {user_id}")
    
    return {"message": "تم تحديث الصلاحيات بنجاح"}


@router.put("/{user_id}/suspend")
async def suspend_user(user_id: str, current_user: User = Depends(get_current_user)):
    """Suspend or reactivate a user"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لتعليق المستخدمين")
    
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="لا يمكنك تعليق حسابك الخاص")
    
    user = await db.users.find_one({"id": user_id, "company_id": current_user.company_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    new_status = "suspended" if user.get("status", "active") == "active" else "active"
    await db.users.update_one(
        {"id": user_id, "company_id": current_user.company_id}, 
        {"$set": {"status": new_status}}
    )
    await log_activity(None, current_user.id, current_user.company_id, "suspend_user", f"تم تعليق/تفعيل المستخدم {user.get('full_name')}")
    
    return {"message": "تم تحديث حالة المستخدم بنجاح", "status": new_status}


@router.delete("/{user_id}")
async def delete_user(user_id: str, current_user: User = Depends(get_current_user)):
    """Delete a user"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لحذف المستخدمين")
    
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="لا يمكنك حذف حسابك الخاص")
    
    user = await db.users.find_one({"id": user_id, "company_id": current_user.company_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    await db.users.delete_one({"id": user_id, "company_id": current_user.company_id})
    await log_activity(None, current_user.id, current_user.company_id, "delete_user", f"تم حذف المستخدم {user.get('full_name')}")
    
    await log_employee_activity(
        company_id=current_user.company_id,
        user=current_user,
        action="delete",
        target_type="user",
        target_id=user_id,
        target_name=user.get('full_name', ''),
        details={"deleted_user_email": user.get('email')}
    )
    
    return {"message": "تم حذف المستخدم بنجاح"}


@router.put("/{user_id}/change-password")
async def change_user_password(user_id: str, data: ChangePasswordRequest, current_user: User = Depends(get_current_user)):
    """Change user password (general manager only)"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="فقط المدير العام يمكنه تغيير كلمات المرور")
    
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="لتغيير كلمة مرورك، استخدم إعدادات الحساب")
    
    user = await db.users.find_one({"id": user_id, "company_id": current_user.company_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="كلمة المرور يجب أن تكون 6 أحرف على الأقل")
    
    hashed_password = get_password_hash(data.new_password)
    
    await db.users.update_one(
        {"id": user_id, "company_id": current_user.company_id},
        {"$set": {"password": hashed_password}}
    )
    
    await log_activity(None, current_user.id, current_user.company_id, "change_password", f"تم تغيير كلمة مرور المستخدم {user.get('full_name')}")
    
    await log_employee_activity(
        company_id=current_user.company_id,
        user=current_user,
        action="update",
        target_type="user",
        target_id=user_id,
        target_name=user.get('full_name', ''),
        details={"action": "password_change"}
    )
    
    return {"message": "تم تغيير كلمة المرور بنجاح"}
