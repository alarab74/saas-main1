"""
Enterprise Configuration Settings
إعدادات متقدمة للنظام - دعم 10,000+ شركة
"""
import os
from pathlib import Path
from typing import Optional, List
from pydantic import field_validator
from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings with validation"""
    
    # Environment
    ENVIRONMENT: str = "development"  # development, staging, production
    DEBUG: bool = False
    
    # MongoDB
    MONGO_URL: str
    DB_NAME: str
    MONGO_MIN_POOL_SIZE: int = 10
    MONGO_MAX_POOL_SIZE: int = 100
    MONGO_MAX_IDLE_TIME_MS: int = 30000
    MONGO_CONNECT_TIMEOUT_MS: int = 5000
    MONGO_SERVER_SELECTION_TIMEOUT_MS: int = 5000
    
    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    
    # Super Admin
    SUPER_ADMIN_EMAIL: str = "muhamed.alarab74@gmail.com"
    SUPER_ADMIN_KEY: str = "super-admin-key-change-me"
    
    # Email (Resend)
    RESEND_API_KEY: str = ""
    
    # CORS
    CORS_ORIGINS: str = "*"
    
    # Google Drive
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_DRIVE_REDIRECT_URI: str = ""
    FRONTEND_URL: str = ""
    
    # Rate Limiting
    RATE_LIMIT_REQUESTS: int = 100
    RATE_LIMIT_WINDOW_SECONDS: int = 60
    
    # Pagination
    DEFAULT_PAGE_SIZE: int = 50
    MAX_PAGE_SIZE: int = 500
    
    # Audit Logging
    AUDIT_LOG_ENABLED: bool = True
    AUDIT_LOG_RETENTION_DAYS: int = 90
    
    # Performance
    ENABLE_QUERY_CACHE: bool = True
    CACHE_TTL_SECONDS: int = 300
    
    # Request
    MAX_REQUEST_SIZE_MB: int = 50
    REQUEST_TIMEOUT_SECONDS: int = 30
    
    @field_validator('ENVIRONMENT')
    @classmethod
    def validate_environment(cls, v):
        allowed = ['development', 'staging', 'production']
        if v not in allowed:
            raise ValueError(f'ENVIRONMENT must be one of {allowed}')
        return v
    
    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS origins string to list"""
        if self.CORS_ORIGINS == "*":
            return ["*"]
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]
    
    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"
    
    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"
    
    class Config:
        env_file = Path(__file__).parent.parent / ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance"""
    return Settings()


# Export settings for backwards compatibility
settings = get_settings()

# Legacy exports
MONGO_URL = settings.MONGO_URL
DB_NAME = settings.DB_NAME
SECRET_KEY = settings.SECRET_KEY
ALGORITHM = settings.ALGORITHM
ACCESS_TOKEN_EXPIRE_MINUTES = settings.ACCESS_TOKEN_EXPIRE_MINUTES
SUPER_ADMIN_EMAIL = settings.SUPER_ADMIN_EMAIL
SUPER_ADMIN_KEY = settings.SUPER_ADMIN_KEY
RESEND_API_KEY = settings.RESEND_API_KEY
CORS_ORIGINS = settings.cors_origins_list
GOOGLE_CLIENT_ID = settings.GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET = settings.GOOGLE_CLIENT_SECRET
GOOGLE_DRIVE_REDIRECT_URI = settings.GOOGLE_DRIVE_REDIRECT_URI
FRONTEND_URL = settings.FRONTEND_URL
