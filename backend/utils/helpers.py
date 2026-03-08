"""
Utility helper functions
"""
from datetime import datetime, timezone


def parse_datetime(value):
    """Parse datetime from string if needed"""
    if isinstance(value, str):
        return datetime.fromisoformat(value)
    return value


def to_iso_string(dt: datetime) -> str:
    """Convert datetime to ISO string"""
    return dt.isoformat()


def now_utc() -> datetime:
    """Get current UTC datetime"""
    return datetime.now(timezone.utc)
