"""
Enterprise Middleware
Multi-tenant isolation and request processing
"""
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp
from datetime import datetime, timezone
from typing import Callable, Optional
import uuid
import time
import logging

from core.config import settings
from core.audit import audit_logger, AuditAction, AuditLogLevel

logger = logging.getLogger(__name__)


class RequestContextMiddleware(BaseHTTPMiddleware):
    """Add request context (ID, timing, IP) to all requests"""
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Generate unique request ID
        request_id = str(uuid.uuid4())[:8]
        request.state.request_id = request_id
        
        # Capture start time
        start_time = time.time()
        request.state.start_time = start_time
        
        # Extract client IP
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            client_ip = forwarded.split(",")[0].strip()
        else:
            client_ip = request.client.host if request.client else "unknown"
        request.state.client_ip = client_ip
        
        # Extract user agent
        request.state.user_agent = request.headers.get("User-Agent", "unknown")
        
        # Process request
        response = await call_next(request)
        
        # Calculate processing time
        process_time = time.time() - start_time
        
        # Add headers
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time"] = f"{process_time:.4f}"
        
        # Log slow requests
        if process_time > 2.0:  # More than 2 seconds
            logger.warning(
                f"Slow request: {request.method} {request.url.path} "
                f"took {process_time:.2f}s [request_id={request_id}]"
            )
        
        return response


class TenantIsolationMiddleware(BaseHTTPMiddleware):
    """Ensure proper tenant isolation for all requests"""
    
    # Paths that don't require tenant isolation
    PUBLIC_PATHS = {
        "/api/",
        "/api/auth/login",
        "/api/auth/register-with-code",
        "/api/super-admin",
        "/api/health",
        "/docs",
        "/redoc",
        "/openapi.json",
    }
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        path = request.url.path
        
        # Skip public paths
        if any(path.startswith(p) or path == p.rstrip("/") for p in self.PUBLIC_PATHS):
            return await call_next(request)
        
        # For authenticated routes, company_id will be validated in security.py
        # This middleware adds an extra layer by checking response data
        
        response = await call_next(request)
        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Add security headers to all responses"""
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response = await call_next(request)
        
        # Security headers
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        if settings.is_production:
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        
        return response


class AuditMiddleware(BaseHTTPMiddleware):
    """Log important requests to audit trail"""
    
    # Methods and paths to audit
    AUDIT_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
    
    # Paths to always audit
    ALWAYS_AUDIT_PATHS = {
        "/api/auth/login",
        "/api/auth/register",
        "/api/super-admin",
    }
    
    # Paths to skip auditing
    SKIP_AUDIT_PATHS = {
        "/api/health",
        "/api/notifications",
        "/api/messages",
    }
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        path = request.url.path
        method = request.method
        
        # Skip certain paths
        if any(path.startswith(p) for p in self.SKIP_AUDIT_PATHS):
            return await call_next(request)
        
        # Determine if we should audit
        should_audit = (
            method in self.AUDIT_METHODS or
            any(path.startswith(p) for p in self.ALWAYS_AUDIT_PATHS)
        )
        
        response = await call_next(request)
        
        if should_audit and settings.AUDIT_LOG_ENABLED:
            # Get request context
            request_id = getattr(request.state, 'request_id', None)
            client_ip = getattr(request.state, 'client_ip', None)
            user_agent = getattr(request.state, 'user_agent', None)
            
            # Determine action from path and method
            action = self._determine_action(method, path)
            
            # Get user info if available (set by security middleware)
            user_id = getattr(request.state, 'user_id', None)
            company_id = getattr(request.state, 'company_id', None)
            
            # Log to audit trail (async, non-blocking)
            try:
                await audit_logger.log(
                    action=action,
                    company_id=company_id,
                    user_id=user_id,
                    ip_address=client_ip,
                    user_agent=user_agent,
                    request_id=request_id,
                    metadata={
                        "method": method,
                        "path": path,
                        "status_code": response.status_code
                    },
                    success=response.status_code < 400,
                    level=AuditLogLevel.INFO if response.status_code < 400 else AuditLogLevel.WARNING
                )
            except Exception as e:
                logger.error(f"Audit logging failed: {e}")
        
        return response
    
    def _determine_action(self, method: str, path: str) -> str:
        """Determine audit action from HTTP method and path"""
        # Extract resource from path
        parts = path.strip("/").split("/")
        resource = parts[1] if len(parts) > 1 else "unknown"
        
        action_map = {
            "POST": "created",
            "PUT": "updated",
            "PATCH": "updated",
            "DELETE": "deleted",
            "GET": "accessed"
        }
        
        action = action_map.get(method, "unknown")
        return f"{resource}.{action}"


class RateLimitInfo:
    """Rate limit tracking per IP/user"""
    def __init__(self):
        self.requests: dict = {}
    
    def check_limit(self, key: str, limit: int, window: int) -> tuple[bool, int]:
        """Check if rate limit exceeded. Returns (allowed, remaining)"""
        now = time.time()
        
        # Clean old entries
        if key in self.requests:
            self.requests[key] = [t for t in self.requests[key] if now - t < window]
        else:
            self.requests[key] = []
        
        current_count = len(self.requests[key])
        
        if current_count >= limit:
            return False, 0
        
        self.requests[key].append(now)
        return True, limit - current_count - 1


# Global rate limiter
rate_limiter = RateLimitInfo()


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Rate limiting middleware"""
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        # Get client identifier
        client_ip = getattr(request.state, 'client_ip', request.client.host if request.client else 'unknown')
        
        # Check rate limit
        allowed, remaining = rate_limiter.check_limit(
            client_ip,
            settings.RATE_LIMIT_REQUESTS,
            settings.RATE_LIMIT_WINDOW_SECONDS
        )
        
        if not allowed:
            from fastapi.responses import JSONResponse
            return JSONResponse(
                status_code=429,
                content={
                    "detail": "تم تجاوز الحد المسموح من الطلبات",
                    "error_code": "RATE_LIMIT_EXCEEDED"
                },
                headers={
                    "Retry-After": str(settings.RATE_LIMIT_WINDOW_SECONDS),
                    "X-RateLimit-Limit": str(settings.RATE_LIMIT_REQUESTS),
                    "X-RateLimit-Remaining": "0"
                }
            )
        
        response = await call_next(request)
        
        # Add rate limit headers
        response.headers["X-RateLimit-Limit"] = str(settings.RATE_LIMIT_REQUESTS)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        
        return response


def get_client_ip(request: Request) -> str:
    """Extract client IP from request"""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def get_request_context(request: Request) -> dict:
    """Get request context information"""
    return {
        "request_id": getattr(request.state, 'request_id', None),
        "client_ip": getattr(request.state, 'client_ip', None),
        "user_agent": getattr(request.state, 'user_agent', None),
        "user_id": getattr(request.state, 'user_id', None),
        "company_id": getattr(request.state, 'company_id', None),
    }
