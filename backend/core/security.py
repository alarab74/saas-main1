"""
Enterprise Security Module
أمان على مستوى المؤسسات - مع تسجيل الأحداث
"""
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
from fastapi import HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
import logging

from core.config import settings
from core.database import db
from core.exceptions import (
    AuthenticationError,
    InvalidTokenError,
    TokenExpiredError,
    SubscriptionExpiredError,
    SubscriptionSuspendedError
)
from models.user import User

logger = logging.getLogger(__name__)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash"""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash a password"""
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Create a JWT access token"""
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({
        "exp": expire,
        "iat": datetime.now(timezone.utc)
    })
    
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt


def decode_token(token: str) -> dict:
    """Decode and validate JWT token"""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise TokenExpiredError()
    except JWTError:
        raise InvalidTokenError()


async def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> User:
    """Get current authenticated user from JWT token with enhanced security"""
    try:
        token = credentials.credentials
        payload = decode_token(token)
        
        user_id: str = payload.get("sub")
        if user_id is None:
            raise InvalidTokenError()
        
        # Check if this is a support access token
        is_support = payload.get("is_support", False)
        if is_support:
            company_id = payload.get("company_id")
            
            # Set request state for middleware
            request.state.user_id = user_id
            request.state.company_id = company_id
            request.state.is_support = True
            
            return User(
                id=user_id,
                email="support@system.admin",
                full_name="دعم النظام",
                role="general_manager",
                company_id=company_id,
                created_at=datetime.now(timezone.utc)
            )
        
    except (TokenExpiredError, InvalidTokenError):
        raise
    except Exception as e:
        logger.error(f"Token validation error: {e}")
        raise InvalidTokenError()
    
    # Get user from database
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is None:
        raise AuthenticationError("المستخدم غير موجود")
    
    # Check if user is suspended
    if user.get('status') == 'suspended':
        raise AuthenticationError("تم تعليق حسابك. يرجى التواصل مع المدير")
    
    # Convert ISO string to datetime if needed
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    # Check subscription status
    company = await db.companies.find_one({"id": user['company_id']}, {"_id": 0})
    if company:
        if isinstance(company.get('subscription_end'), str):
            company['subscription_end'] = datetime.fromisoformat(company['subscription_end'])
        
        sub_end = company.get('subscription_end')
        if sub_end:
            if sub_end.tzinfo is None:
                sub_end = sub_end.replace(tzinfo=timezone.utc)
            
            if sub_end < datetime.now(timezone.utc):
                # Update subscription status
                await db.companies.update_one(
                    {"id": company['id']},
                    {"$set": {"subscription_status": "expired"}}
                )
                raise SubscriptionExpiredError()
        
        if company.get('subscription_status') == "suspended":
            raise SubscriptionSuspendedError()
    
    # Set request state for middleware and audit
    request.state.user_id = user_id
    request.state.company_id = user['company_id']
    request.state.user_email = user.get('email')
    request.state.user_role = user.get('role')
    
    return User(**user)


async def get_optional_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)
) -> Optional[User]:
    """Get current user if authenticated, None otherwise"""
    if not credentials:
        return None
    
    try:
        return await get_current_user(request, credentials)
    except Exception:
        return None


def require_roles(*allowed_roles):
    """Dependency to require specific user roles"""
    async def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            from core.exceptions import PermissionDeniedError
            raise PermissionDeniedError()
        return current_user
    return role_checker


# Role shortcuts
require_admin = require_roles("general_manager")
require_supervisor = require_roles("general_manager", "project_supervisor")
require_any_supervisor = require_roles("general_manager", "project_supervisor", "work_supervisor")


# Legacy exports for backwards compatibility
SECRET_KEY = settings.SECRET_KEY
ALGORITHM = settings.ALGORITHM
ACCESS_TOKEN_EXPIRE_MINUTES = settings.ACCESS_TOKEN_EXPIRE_MINUTES
