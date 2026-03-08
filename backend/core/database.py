"""
Enterprise Database Management
إدارة قاعدة البيانات - محسّنة لـ 10,000+ شركة
"""
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import IndexModel, ASCENDING, DESCENDING
from typing import Optional
import logging

from core.config import settings

logger = logging.getLogger(__name__)


class DatabaseManager:
    """Enterprise-grade database manager with connection pooling"""
    
    _client: Optional[AsyncIOMotorClient] = None
    _db: Optional[AsyncIOMotorDatabase] = None
    
    @classmethod
    def get_client(cls) -> AsyncIOMotorClient:
        """Get or create MongoDB client with optimized connection pool"""
        if cls._client is None:
            cls._client = AsyncIOMotorClient(
                settings.MONGO_URL,
                minPoolSize=settings.MONGO_MIN_POOL_SIZE,
                maxPoolSize=settings.MONGO_MAX_POOL_SIZE,
                maxIdleTimeMS=settings.MONGO_MAX_IDLE_TIME_MS,
                connectTimeoutMS=settings.MONGO_CONNECT_TIMEOUT_MS,
                serverSelectionTimeoutMS=settings.MONGO_SERVER_SELECTION_TIMEOUT_MS,
            )
            logger.info(f"MongoDB client created with pool size: {settings.MONGO_MIN_POOL_SIZE}-{settings.MONGO_MAX_POOL_SIZE}")
        return cls._client
    
    @classmethod
    def get_database(cls) -> AsyncIOMotorDatabase:
        """Get database instance"""
        if cls._db is None:
            cls._db = cls.get_client()[settings.DB_NAME]
        return cls._db
    
    @classmethod
    async def close(cls):
        """Close database connection"""
        if cls._client:
            cls._client.close()
            cls._client = None
            cls._db = None
            logger.info("MongoDB connection closed")
    
    @classmethod
    async def health_check(cls) -> dict:
        """Check database health"""
        try:
            await cls.get_client().admin.command('ping')
            return {"status": "healthy", "message": "Database connected"}
        except Exception as e:
            return {"status": "unhealthy", "message": str(e)}
    
    @classmethod
    async def create_indexes(cls):
        """Create optimized indexes for enterprise scale"""
        db = cls.get_database()
        
        # Index definitions for each collection
        index_configs = {
            # Companies - Core tenant table
            "companies": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("support_code", ASCENDING)], unique=True, sparse=True),
                IndexModel([("activation_code", ASCENDING)]),
                IndexModel([("subscription_status", ASCENDING)]),
                IndexModel([("subscription_end", ASCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
            ],
            
            # Users - High traffic collection
            "users": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("email", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("role", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("status", ASCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
            ],
            
            # Projects - Frequently queried
            "projects": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("status", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("manager_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("created_at", DESCENDING)]),
            ],
            
            # Workers - Large collection
            "workers": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("project_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("status", ASCENDING)]),
                IndexModel([("project_id", ASCENDING)]),
            ],
            
            # Worker Groups
            "worker_groups": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("project_id", ASCENDING)]),
                IndexModel([("supervisor_id", ASCENDING)]),
            ],
            
            # Expenses
            "expenses": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("project_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("date", DESCENDING)]),
            ],
            
            # Invoices
            "invoices": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("project_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("status", ASCENDING)]),
            ],
            
            # Messages
            "messages": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("sender_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("receiver_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("created_at", DESCENDING)]),
            ],
            
            # Notifications
            "notifications": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING), ("user_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("user_id", ASCENDING), ("read", ASCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
            ],
            
            # Notes
            "notes": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING), ("user_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("project_id", ASCENDING)]),
            ],
            
            # Activity Logs - High volume, needs TTL
            "activity_logs": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("project_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("user_id", ASCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
            ],
            
            # Employee Activity Logs
            "employee_activity_logs": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("user_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("target_type", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("action", ASCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
            ],
            
            # Audit Logs - Enterprise audit trail
            "audit_logs": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("user_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("action", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("resource_type", ASCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
                IndexModel([("ip_address", ASCENDING)]),
            ],
            
            # Activation Codes
            "activation_codes": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("code", ASCENDING)], unique=True),
                IndexModel([("is_used", ASCENDING)]),
            ],
            
            # Company Settings
            "company_settings": [
                IndexModel([("company_id", ASCENDING)], unique=True),
            ],
            
            # Drive Settings
            "drive_settings": [
                IndexModel([("company_id", ASCENDING)], unique=True),
            ],
            
            # Drive Simple Settings
            "drive_simple_settings": [
                IndexModel([("company_id", ASCENDING)], unique=True),
            ],
            
            # Project Files
            "project_files": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING), ("project_id", ASCENDING)]),
            ],
            
            # Risks
            "risks": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("project_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING), ("status", ASCENDING)]),
                IndexModel([("status", ASCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
            ],
            
            # Risk History
            "risk_history": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("risk_id", ASCENDING)]),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
            ],
            
            # Subscription Plans
            "subscription_plans": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("name", ASCENDING)], unique=True),
            ],
            
            # Subscription History
            "subscription_history": [
                IndexModel([("id", ASCENDING)], unique=True),
                IndexModel([("company_id", ASCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
            ],
        }
        
        # Create indexes
        created_count = 0
        for collection_name, indexes in index_configs.items():
            try:
                collection = db[collection_name]
                await collection.create_indexes(indexes)
                created_count += len(indexes)
                logger.info(f"Created {len(indexes)} indexes for {collection_name}")
            except Exception as e:
                logger.error(f"Error creating indexes for {collection_name}: {e}")
        
        logger.info(f"Total indexes created/verified: {created_count}")
        return created_count


# Global database instance for backwards compatibility
client = DatabaseManager.get_client()
db = DatabaseManager.get_database()


async def shutdown_db():
    """Close database connection"""
    await DatabaseManager.close()


async def init_db():
    """Initialize database with indexes"""
    await DatabaseManager.create_indexes()
