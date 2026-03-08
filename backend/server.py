"""
Server module - Re-exports from main.py for backwards compatibility with supervisor
نظام إدارة المشاريع - Clean Architecture v2.0.0
"""
from main import app

# Re-export app for uvicorn
__all__ = ['app']
