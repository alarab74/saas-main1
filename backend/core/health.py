"""
Enterprise Health Check and Monitoring
فحص صحة النظام والمراقبة
"""
from fastapi import APIRouter, Depends
from datetime import datetime, timezone
from typing import Dict, Any
import platform
import psutil
import os

from core.database import DatabaseManager, db
from core.config import settings

router = APIRouter(tags=["Health"])


@router.get("/health")
async def health_check() -> Dict[str, Any]:
    """Basic health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": "3.0.0-enterprise"
    }


@router.get("/health/detailed")
async def detailed_health_check() -> Dict[str, Any]:
    """Detailed health check with all components"""
    
    # Database health
    db_health = await DatabaseManager.health_check()
    
    # System metrics
    memory = psutil.virtual_memory()
    disk = psutil.disk_usage('/')
    
    system_health = {
        "cpu_percent": psutil.cpu_percent(),
        "memory_percent": memory.percent,
        "memory_available_mb": memory.available // (1024 * 1024),
        "disk_percent": disk.percent,
        "disk_free_gb": disk.free // (1024 * 1024 * 1024),
    }
    
    # Overall status
    overall_status = "healthy"
    if db_health["status"] != "healthy":
        overall_status = "degraded"
    if memory.percent > 90 or disk.percent > 90:
        overall_status = "warning"
    
    return {
        "status": overall_status,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "version": "3.0.0-enterprise",
        "environment": settings.ENVIRONMENT,
        "components": {
            "database": db_health,
            "system": system_health
        },
        "python_version": platform.python_version(),
        "platform": platform.platform()
    }


@router.get("/health/ready")
async def readiness_check() -> Dict[str, str]:
    """Kubernetes readiness probe"""
    db_health = await DatabaseManager.health_check()
    
    if db_health["status"] != "healthy":
        from fastapi import HTTPException
        raise HTTPException(status_code=503, detail="Database not ready")
    
    return {"status": "ready"}


@router.get("/health/live")
async def liveness_check() -> Dict[str, str]:
    """Kubernetes liveness probe"""
    return {"status": "alive"}


@router.get("/metrics")
async def get_metrics() -> Dict[str, Any]:
    """Application metrics endpoint"""
    
    # Get collection counts
    collections_stats = {}
    try:
        collections = ["companies", "users", "projects", "workers", "worker_groups"]
        for coll in collections:
            count = await db[coll].count_documents({})
            collections_stats[coll] = count
    except Exception as e:
        collections_stats["error"] = str(e)
    
    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "database": {
            "collections": collections_stats
        },
        "configuration": {
            "environment": settings.ENVIRONMENT,
            "debug": settings.DEBUG,
            "rate_limit": f"{settings.RATE_LIMIT_REQUESTS}/{settings.RATE_LIMIT_WINDOW_SECONDS}s",
            "audit_enabled": settings.AUDIT_LOG_ENABLED
        }
    }
