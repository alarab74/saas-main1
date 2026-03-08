"""
Enterprise FastAPI Application
نظام إدارة المشاريع متعدد المستأجرين - Enterprise Edition v3.0.0
مُحسّن لدعم 10,000+ شركة
"""
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging

# Core imports
from core.config import settings
from core.database import DatabaseManager, init_db, shutdown_db
from core.middleware import (
    RequestContextMiddleware,
    SecurityHeadersMiddleware,
    AuditMiddleware,
    RateLimitMiddleware
)
from core.error_handlers import register_exception_handlers
from core.health import router as health_router

# Import all routers
from routes import auth, users, projects, workers, groups, finance
from routes import communication, files, activities, company, drive, super_admin
from routes import admin_routes

# Configure logging
logging.basicConfig(
    level=logging.DEBUG if settings.DEBUG else logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    # Startup
    logger.info(f"Starting application in {settings.ENVIRONMENT} mode")
    logger.info(f"Database: {settings.DB_NAME}")
    
    # Initialize database indexes
    try:
        await init_db()
        logger.info("Database indexes initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize database indexes: {e}")
    
    yield
    
    # Shutdown
    logger.info("Shutting down application...")
    await shutdown_db()
    logger.info("Application shutdown complete")


# Create the main app
app = FastAPI(
    title="نظام إدارة المشاريع - Enterprise",
    description="نظام متكامل لإدارة المشاريع متعدد المستأجرين - محسّن لـ 10,000+ شركة",
    version="3.0.0-enterprise",
    lifespan=lifespan,
    docs_url="/docs" if settings.is_development else None,
    redoc_url="/redoc" if settings.is_development else None,
)

# Register exception handlers
register_exception_handlers(app)

# Add middleware (order matters - first added = last executed)
# 1. CORS - must be first
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=settings.cors_origins_list if settings.cors_origins_list != ["*"] else ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. Security headers
app.add_middleware(SecurityHeadersMiddleware)

# 3. Request context (ID, timing, IP)
app.add_middleware(RequestContextMiddleware)

# 4. Rate limiting
if settings.is_production:
    app.add_middleware(RateLimitMiddleware)

# 5. Audit logging
if settings.AUDIT_LOG_ENABLED:
    app.add_middleware(AuditMiddleware)


# Root endpoint
@app.get("/api/")
async def root():
    return {
        "message": "مرحباً بك في نظام إدارة المشاريع - Enterprise Edition",
        "version": "3.0.0-enterprise",
        "environment": settings.ENVIRONMENT
    }


# Include health check routes
app.include_router(health_router, prefix="/api")

# Include all business routers with /api prefix
app.include_router(auth.router, prefix="/api")
app.include_router(users.router, prefix="/api")
app.include_router(projects.router, prefix="/api")
app.include_router(workers.router, prefix="/api")
app.include_router(groups.router, prefix="/api")
app.include_router(finance.router, prefix="/api")
app.include_router(communication.router, prefix="/api")
app.include_router(files.router, prefix="/api")
app.include_router(activities.router, prefix="/api")
app.include_router(company.router, prefix="/api")
app.include_router(drive.router, prefix="/api")
app.include_router(super_admin.router, prefix="/api")
app.include_router(admin_routes.router, prefix="/api")


# Log startup info
logger.info("=" * 60)
logger.info("Enterprise Project Management System v3.0.0")
logger.info(f"Environment: {settings.ENVIRONMENT}")
logger.info(f"Debug Mode: {settings.DEBUG}")
logger.info(f"Audit Logging: {settings.AUDIT_LOG_ENABLED}")
logger.info(f"Rate Limiting: {settings.RATE_LIMIT_REQUESTS}/{settings.RATE_LIMIT_WINDOW_SECONDS}s")
logger.info(f"MongoDB Pool: {settings.MONGO_MIN_POOL_SIZE}-{settings.MONGO_MAX_POOL_SIZE}")
logger.info("=" * 60)
