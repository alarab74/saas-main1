"""
Enterprise Exceptions and Error Handling
معالجة الأخطاء المركزية
"""
from fastapi import HTTPException, status
from typing import Optional, Any, Dict


class AppException(Exception):
    """Base application exception"""
    
    def __init__(
        self,
        message: str,
        error_code: str,
        status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR,
        details: Optional[Dict[str, Any]] = None
    ):
        self.message = message
        self.error_code = error_code
        self.status_code = status_code
        self.details = details or {}
        super().__init__(message)


# Authentication Errors
class AuthenticationError(AppException):
    """Authentication failed"""
    def __init__(self, message: str = "فشل في المصادقة", details: Dict = None):
        super().__init__(
            message=message,
            error_code="AUTH_FAILED",
            status_code=status.HTTP_401_UNAUTHORIZED,
            details=details
        )


class InvalidTokenError(AppException):
    """Invalid or expired token"""
    def __init__(self, message: str = "رمز المصادقة غير صالح أو منتهي الصلاحية"):
        super().__init__(
            message=message,
            error_code="INVALID_TOKEN",
            status_code=status.HTTP_401_UNAUTHORIZED
        )


class TokenExpiredError(AppException):
    """Token has expired"""
    def __init__(self, message: str = "انتهت صلاحية رمز المصادقة"):
        super().__init__(
            message=message,
            error_code="TOKEN_EXPIRED",
            status_code=status.HTTP_401_UNAUTHORIZED
        )


# Authorization Errors
class PermissionDeniedError(AppException):
    """User doesn't have permission"""
    def __init__(self, message: str = "ليس لديك صلاحية للقيام بهذا الإجراء"):
        super().__init__(
            message=message,
            error_code="PERMISSION_DENIED",
            status_code=status.HTTP_403_FORBIDDEN
        )


class TenantAccessError(AppException):
    """Attempt to access another tenant's data"""
    def __init__(self, message: str = "محاولة وصول غير مصرح بها لبيانات شركة أخرى"):
        super().__init__(
            message=message,
            error_code="TENANT_ACCESS_DENIED",
            status_code=status.HTTP_403_FORBIDDEN
        )


# Subscription Errors
class SubscriptionExpiredError(AppException):
    """Company subscription has expired"""
    def __init__(self, message: str = "انتهت صلاحية اشتراك شركتك. يرجى التواصل مع الإدارة للتجديد"):
        super().__init__(
            message=message,
            error_code="SUBSCRIPTION_EXPIRED",
            status_code=status.HTTP_403_FORBIDDEN
        )


class SubscriptionSuspendedError(AppException):
    """Company subscription is suspended"""
    def __init__(self, message: str = "تم تعليق اشتراك شركتك. يرجى التواصل مع الإدارة"):
        super().__init__(
            message=message,
            error_code="SUBSCRIPTION_SUSPENDED",
            status_code=status.HTTP_403_FORBIDDEN
        )


# Resource Errors
class ResourceNotFoundError(AppException):
    """Resource not found"""
    def __init__(self, resource_type: str, resource_id: str = None):
        message = f"{resource_type} غير موجود"
        if resource_id:
            message = f"{resource_type} بالمعرف {resource_id} غير موجود"
        super().__init__(
            message=message,
            error_code="RESOURCE_NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
            details={"resource_type": resource_type, "resource_id": resource_id}
        )


class DuplicateResourceError(AppException):
    """Resource already exists"""
    def __init__(self, resource_type: str, field: str = None):
        message = f"{resource_type} موجود بالفعل"
        if field:
            message = f"{field} مستخدم بالفعل"
        super().__init__(
            message=message,
            error_code="DUPLICATE_RESOURCE",
            status_code=status.HTTP_409_CONFLICT,
            details={"resource_type": resource_type, "field": field}
        )


# Validation Errors
class ValidationError(AppException):
    """Data validation failed"""
    def __init__(self, message: str, field: str = None, details: Dict = None):
        super().__init__(
            message=message,
            error_code="VALIDATION_ERROR",
            status_code=status.HTTP_400_BAD_REQUEST,
            details={"field": field, **(details or {})}
        )


class InvalidInputError(AppException):
    """Invalid input provided"""
    def __init__(self, message: str, details: Dict = None):
        super().__init__(
            message=message,
            error_code="INVALID_INPUT",
            status_code=status.HTTP_400_BAD_REQUEST,
            details=details
        )


# Rate Limiting
class RateLimitExceededError(AppException):
    """Too many requests"""
    def __init__(self, message: str = "تم تجاوز الحد المسموح من الطلبات. يرجى المحاولة لاحقاً"):
        super().__init__(
            message=message,
            error_code="RATE_LIMIT_EXCEEDED",
            status_code=status.HTTP_429_TOO_MANY_REQUESTS
        )


# Database Errors
class DatabaseError(AppException):
    """Database operation failed"""
    def __init__(self, message: str = "حدث خطأ في قاعدة البيانات"):
        super().__init__(
            message=message,
            error_code="DATABASE_ERROR",
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# External Service Errors
class ExternalServiceError(AppException):
    """External service call failed"""
    def __init__(self, service: str, message: str = None):
        msg = message or f"فشل في الاتصال بخدمة {service}"
        super().__init__(
            message=msg,
            error_code="EXTERNAL_SERVICE_ERROR",
            status_code=status.HTTP_502_BAD_GATEWAY,
            details={"service": service}
        )


# File Errors
class FileTooLargeError(AppException):
    """File size exceeds limit"""
    def __init__(self, max_size_mb: int):
        super().__init__(
            message=f"حجم الملف يتجاوز الحد المسموح ({max_size_mb} ميجابايت)",
            error_code="FILE_TOO_LARGE",
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            details={"max_size_mb": max_size_mb}
        )


class InvalidFileTypeError(AppException):
    """File type not allowed"""
    def __init__(self, allowed_types: list):
        super().__init__(
            message=f"نوع الملف غير مسموح. الأنواع المسموحة: {', '.join(allowed_types)}",
            error_code="INVALID_FILE_TYPE",
            status_code=status.HTTP_400_BAD_REQUEST,
            details={"allowed_types": allowed_types}
        )
