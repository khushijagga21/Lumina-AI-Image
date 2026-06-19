import uuid
from typing import Any, List

from sqlalchemy import JSON, String
from sqlalchemy.types import TypeDecorator, CHAR


class GUID(TypeDecorator):
    """UUID type that works on PostgreSQL and SQLite."""

    impl = CHAR
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            from sqlalchemy.dialects.postgresql import UUID as PG_UUID

            return dialect.type_descriptor(PG_UUID(as_uuid=True))
        return dialect.type_descriptor(String(36))

    def process_bind_param(self, value, dialect):
        if value is None:
            return value
        if dialect.name == "postgresql":
            return value
        if isinstance(value, uuid.UUID):
            return str(value)
        return str(uuid.UUID(str(value)))

    def process_result_value(self, value, dialect):
        if value is None:
            return value
        if isinstance(value, uuid.UUID):
            return value
        return uuid.UUID(str(value))


class UUIDList(TypeDecorator):
    """List of UUIDs stored as JSON (SQLite) or PostgreSQL ARRAY."""

    impl = JSON
    cache_ok = True

    def load_dialect_impl(self, dialect):
        if dialect.name == "postgresql":
            from sqlalchemy.dialects.postgresql import ARRAY, UUID as PG_UUID

            return dialect.type_descriptor(ARRAY(PG_UUID(as_uuid=True)))
        return dialect.type_descriptor(JSON())

    def process_bind_param(self, value: List[uuid.UUID] | None, dialect):
        if value is None:
            return []
        if dialect.name == "postgresql":
            return value
        return [str(v) for v in value]

    def process_result_value(self, value: Any, dialect):
        if not value:
            return []
        if dialect.name == "postgresql":
            return list(value)
        return [uuid.UUID(str(v)) for v in value]
