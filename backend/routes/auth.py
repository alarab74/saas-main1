"""
Authentication routes
"""
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, timezone, timedelta

from core.database import db
from core.security import verify_password, get_password_hash, create_access_token, get_current_user
from models.user import User, UserRole
from models.company import Company
from schemas.auth import UserLogin, UserCreateWithCode, Token
from schemas.user import UserCreate

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register-with-code", response_model=Token)
async def register_with_activation_code(user_data: UserCreateWithCode):
    """Register a new company with activation code"""
    # Check if activation code exists and not used
    code = await db.activation_codes.find_one({"code": user_data.activation_code}, {"_id": 0})
    if not code:
        raise HTTPException(status_code=400, detail="كود التفعيل غير صحيح")
    
    if code['is_used']:
        raise HTTPException(status_code=400, detail="كود التفعيل مستخدم بالفعل")
    
    # Check if email already exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="البريد الإلكتروني مستخدم بالفعل")
    
    # Create company
    subscription_end = datetime.now(timezone.utc) + timedelta(days=code['duration_days'])
    company = Company(
        company_name=user_data.company_name,
        activation_code=user_data.activation_code,
        subscription_type=code['subscription_type'],
        subscription_end=subscription_end
    )
    company_doc = company.model_dump()
    company_doc['subscription_start'] = company_doc['subscription_start'].isoformat()
    company_doc['subscription_end'] = company_doc['subscription_end'].isoformat()
    company_doc['created_at'] = company_doc['created_at'].isoformat()
    await db.companies.insert_one(company_doc)
    
    # Create first user (general manager)
    hashed_password = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        role=UserRole.GENERAL_MANAGER,
        company_id=company.id
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['password'] = hashed_password
    
    await db.users.insert_one(doc)
    
    # Mark activation code as used
    await db.activation_codes.update_one(
        {"code": user_data.activation_code},
        {"$set": {
            "is_used": True,
            "used_by_company_id": company.id,
            "used_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Create access token
    access_token = create_access_token(data={"sub": user.id})
    
    return Token(access_token=access_token, user=user)


@router.post("/register", response_model=User)
async def register(user_data: UserCreate, current_user: User = Depends(get_current_user)):
    """Register a new user (only for general manager)"""
    if current_user.role != UserRole.GENERAL_MANAGER:
        raise HTTPException(status_code=403, detail="ليس لديك صلاحية لإنشاء مستخدمين")
    
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="البريد الإلكتروني مستخدم بالفعل")
    
    hashed_password = get_password_hash(user_data.password)
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        role=user_data.role,
        company_id=current_user.company_id
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['password'] = hashed_password
    
    await db.users.insert_one(doc)
    return user


@router.post("/login", response_model=Token)
async def login(credentials: UserLogin):
    """Login with email and password"""
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc or not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="البريد الإلكتروني أو كلمة المرور غير صحيحة")
    
    if isinstance(user_doc.get('created_at'), str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**{k: v for k, v in user_doc.items() if k != 'password'})
    access_token = create_access_token(data={"sub": user.id})
    
    return Token(access_token=access_token, user=user)


@router.get("/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    """Get current user info"""
    return current_user


@router.get("/subscription")
async def get_subscription_info(current_user: User = Depends(get_current_user)):
    """Get subscription information"""
    company = await db.companies.find_one({"id": current_user.company_id}, {"_id": 0})
    if not company:
        raise HTTPException(status_code=404, detail="الشركة غير موجودة")
    
    if isinstance(company.get('subscription_end'), str):
        company['subscription_end'] = datetime.fromisoformat(company['subscription_end'])
    if isinstance(company.get('subscription_start'), str):
        company['subscription_start'] = datetime.fromisoformat(company['subscription_start'])
    
    days_remaining = (company['subscription_end'] - datetime.now(timezone.utc)).days
    
    return {
        "company_name": company['company_name'],
        "subscription_status": company['subscription_status'],
        "subscription_type": company['subscription_type'],
        "subscription_end": company['subscription_end'].isoformat(),
        "days_remaining": days_remaining
    }
