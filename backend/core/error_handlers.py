"""
Centralized Error Handlers
معالجة الأخطاء المركزية للتطبيق
"""
from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from pydantic import ValidationError
import logging
import traceback

from core.exceptions import AppException
from core.config import settings
from core.audit import audit_logger, AuditLogLevel

logger = logging.getLogger(__name__)


def create_error_response(
    status_code: int,
    message: str,
    error_code: str = "ERROR",
    details: dict = None,
    request_id: str = None
) -> JSONResponse:
    """Create standardized error response"""
    content = {
        "success": False,
        "error": {
            "code": error_code,
            "message": message,
        }
    }
    
    if details:
        content["error"]["details"] = details
    
    if request_id:
        content["request_id"] = request_id
    
    return JSONResponse(
        status_code=status_code,
        content=content
    )


async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
    """Handle application-specific exceptions"""
    request_id = getattr(request.state, 'request_id', None)
    client_ip = getattr(request.state, 'client_ip', None)
    
    # Log the error
    logger.error(
        f"AppException: {exc.error_code} - {exc.message} "
        f"[request_id={request_id}, ip={client_ip}]"
    )
    
    # Audit log for important errors
    if exc.status_code >= 400:
        await audit_logger.log(
            action="error.app_exception",
            level=AuditLogLevel.ERROR if exc.status_code >= 500 else AuditLogLevel.WARNING,
            success=False,
            error_message=exc.message,
            metadata={
                "error_code": exc.error_code,
                "status_code": exc.status_code,
                "path": str(request.url.path)
            },
            ip_address=client_ip,
            request_id=request_id
        )
    
    return create_error_response(
        status_code=exc.status_code,
        message=exc.message,
        error_code=exc.error_code,
        details=exc.details if not settings.is_production else None,
        request_id=request_id
    )


async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    """Handle HTTP exceptions"""
    request_id = getattr(request.state, 'request_id', None)
    
    # Map common status codes to Arabic messages
    message_map = {
        400: "طلب غير صالح",
        401: "غير مصرح - يرجى تسجيل الدخول",
        403: "ممنوع - ليس لديك صلاحية",
        404: "غير موجود",
        405: "طريقة الطلب غير مسموحة",
        409: "تعارض في البيانات",
        422: "خطأ في التحقق من البيانات",
        429: "تم تجاوز الحد المسموح من الطلبات",
        500: "خطأ في الخادم الداخلي",
        502: "خطأ في البوابة",
        503: "الخدمة غير متاحة حالياً",
    }
    
    message = exc.detail if exc.detail else message_map.get(exc.status_code, "حدث خطأ")
    
    return create_error_response(
        status_code=exc.status_code,
        message=message,
        error_code=f"HTTP_{exc.status_code}",
        request_id=request_id
    )


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """Handle Pydantic validation errors"""
    request_id = getattr(request.state, 'request_id', None)
    
    # Extract validation errors
    errors = []
    for error in exc.errors():
        field = " -> ".join(str(loc) for loc in error["loc"])
        errors.append({
            "field": field,
            "message": error["msg"],
            "type": error["type"]
        })
    
    return create_error_response(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        message="خطأ في التحقق من البيانات المدخلة",
        error_code="VALIDATION_ERROR",
        details={"errors": errors} if not settings.is_production else None,
        request_id=request_id
    )


async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Handle unexpected exceptions"""
    request_id = getattr(request.state, 'request_id', None)
    client_ip = getattr(request.state, 'client_ip', None)
    
    # Log full traceback
    logger.error(
        f"Unhandled exception: {type(exc).__name__}: {str(exc)} "
        f"[request_id={request_id}]\n{traceback.format_exc()}"
    )
    
    # Audit log critical errors
    await audit_logger.log(
        action="error.unhandled",
        level=AuditLogLevel.CRITICAL,
        success=False,
        error_message=str(exc),
        metadata={
            "exception_type": type(exc).__name__,
            "path": str(request.url.path),
            "method": request.method
        },
        ip_address=client_ip,
        request_id=request_id
    )
    
    # Don't expose internal errors in production
    message = "حدث خطأ غير متوقع. يرجى المحاولة لاحقاً"
    details = None
    
    if settings.is_development:
        message = f"{type(exc).__name__}: {str(exc)}"
        details = {"traceback": traceback.format_exc()}
    
    return create_error_response(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        message=message,
        error_code="INTERNAL_ERROR",
        details=details,
        request_id=request_id
    )


def register_exception_handlers(app: FastAPI):
    """Register all exception handlers with the app"""
    app.add_exception_handler(AppException, app_exception_handler)
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(Exception, generic_exception_handler)
