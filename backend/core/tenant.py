"""
Multi-Tenant Data Filter
فلترة البيانات حسب الشركة - عزل كامل
"""
from typing import Optional, Dict, Any, List
from fastapi import Request
import logging

from core.database import db
from core.exceptions import TenantAccessError, ResourceNotFoundError

logger = logging.getLogger(__name__)


class TenantFilter:
    """
    Enterprise-grade tenant data isolation
    Ensures all database queries are filtered by company_id
    """
    
    @staticmethod
    def add_company_filter(query: Dict, company_id: str) -> Dict:
        """Add company_id filter to any query"""
        if not company_id:
            raise TenantAccessError("Company ID is required for data access")
        
        filtered_query = query.copy()
        filtered_query["company_id"] = company_id
        return filtered_query
    
    @staticmethod
    async def find_one(
        collection_name: str,
        query: Dict,
        company_id: str,
        projection: Dict = None
    ) -> Optional[Dict]:
        """Find one document with tenant isolation"""
        filtered_query = TenantFilter.add_company_filter(query, company_id)
        
        if projection is None:
            projection = {"_id": 0}
        elif "_id" not in projection:
            projection["_id"] = 0
        
        collection = db[collection_name]
        return await collection.find_one(filtered_query, projection)
    
    @staticmethod
    async def find_many(
        collection_name: str,
        query: Dict,
        company_id: str,
        projection: Dict = None,
        sort: List = None,
        limit: int = 1000,
        skip: int = 0
    ) -> List[Dict]:
        """Find many documents with tenant isolation"""
        filtered_query = TenantFilter.add_company_filter(query, company_id)
        
        if projection is None:
            projection = {"_id": 0}
        elif "_id" not in projection:
            projection["_id"] = 0
        
        collection = db[collection_name]
        cursor = collection.find(filtered_query, projection)
        
        if sort:
            cursor = cursor.sort(sort)
        
        cursor = cursor.skip(skip).limit(limit)
        return await cursor.to_list(limit)
    
    @staticmethod
    async def count(
        collection_name: str,
        query: Dict,
        company_id: str
    ) -> int:
        """Count documents with tenant isolation"""
        filtered_query = TenantFilter.add_company_filter(query, company_id)
        collection = db[collection_name]
        return await collection.count_documents(filtered_query)
    
    @staticmethod
    async def insert_one(
        collection_name: str,
        document: Dict,
        company_id: str
    ) -> str:
        """Insert document with company_id"""
        doc = document.copy()
        doc["company_id"] = company_id
        
        collection = db[collection_name]
        result = await collection.insert_one(doc)
        return str(result.inserted_id)
    
    @staticmethod
    async def update_one(
        collection_name: str,
        query: Dict,
        update: Dict,
        company_id: str
    ) -> int:
        """Update one document with tenant isolation"""
        filtered_query = TenantFilter.add_company_filter(query, company_id)
        
        collection = db[collection_name]
        result = await collection.update_one(filtered_query, update)
        return result.modified_count
    
    @staticmethod
    async def update_many(
        collection_name: str,
        query: Dict,
        update: Dict,
        company_id: str
    ) -> int:
        """Update many documents with tenant isolation"""
        filtered_query = TenantFilter.add_company_filter(query, company_id)
        
        collection = db[collection_name]
        result = await collection.update_many(filtered_query, update)
        return result.modified_count
    
    @staticmethod
    async def delete_one(
        collection_name: str,
        query: Dict,
        company_id: str
    ) -> int:
        """Delete one document with tenant isolation"""
        filtered_query = TenantFilter.add_company_filter(query, company_id)
        
        collection = db[collection_name]
        result = await collection.delete_one(filtered_query)
        return result.deleted_count
    
    @staticmethod
    async def delete_many(
        collection_name: str,
        query: Dict,
        company_id: str
    ) -> int:
        """Delete many documents with tenant isolation"""
        filtered_query = TenantFilter.add_company_filter(query, company_id)
        
        collection = db[collection_name]
        result = await collection.delete_many(filtered_query)
        return result.deleted_count
    
    @staticmethod
    async def aggregate(
        collection_name: str,
        pipeline: List[Dict],
        company_id: str
    ) -> List[Dict]:
        """Run aggregation with tenant isolation"""
        # Prepend $match stage with company_id filter
        tenant_match = {"$match": {"company_id": company_id}}
        filtered_pipeline = [tenant_match] + pipeline
        
        collection = db[collection_name]
        return await collection.aggregate(filtered_pipeline).to_list(None)
    
    @staticmethod
    async def verify_access(
        collection_name: str,
        resource_id: str,
        company_id: str,
        id_field: str = "id"
    ) -> Dict:
        """Verify user has access to resource and return it"""
        result = await TenantFilter.find_one(
            collection_name,
            {id_field: resource_id},
            company_id
        )
        
        if not result:
            raise ResourceNotFoundError(collection_name, resource_id)
        
        return result
    
    @staticmethod
    async def bulk_verify_access(
        collection_name: str,
        resource_ids: List[str],
        company_id: str,
        id_field: str = "id"
    ) -> List[Dict]:
        """Verify access to multiple resources"""
        results = await TenantFilter.find_many(
            collection_name,
            {id_field: {"$in": resource_ids}},
            company_id
        )
        
        found_ids = {r[id_field] for r in results}
        missing_ids = set(resource_ids) - found_ids
        
        if missing_ids:
            raise ResourceNotFoundError(
                collection_name,
                ", ".join(missing_ids)
            )
        
        return results


class TenantContext:
    """
    Context manager for tenant-scoped operations
    Usage:
        async with TenantContext(company_id) as tenant:
            await tenant.find_one("projects", {"id": project_id})
    """
    
    def __init__(self, company_id: str):
        self.company_id = company_id
        self._filter = TenantFilter
    
    async def __aenter__(self):
        return self
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        pass
    
    async def find_one(self, collection: str, query: Dict, projection: Dict = None) -> Optional[Dict]:
        return await self._filter.find_one(collection, query, self.company_id, projection)
    
    async def find_many(self, collection: str, query: Dict, **kwargs) -> List[Dict]:
        return await self._filter.find_many(collection, query, self.company_id, **kwargs)
    
    async def count(self, collection: str, query: Dict) -> int:
        return await self._filter.count(collection, query, self.company_id)
    
    async def insert_one(self, collection: str, document: Dict) -> str:
        return await self._filter.insert_one(collection, document, self.company_id)
    
    async def update_one(self, collection: str, query: Dict, update: Dict) -> int:
        return await self._filter.update_one(collection, query, update, self.company_id)
    
    async def delete_one(self, collection: str, query: Dict) -> int:
        return await self._filter.delete_one(collection, query, self.company_id)
    
    async def verify_access(self, collection: str, resource_id: str) -> Dict:
        return await self._filter.verify_access(collection, resource_id, self.company_id)


# Export singleton
tenant_filter = TenantFilter()
