from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


def ensure_database_exists() -> None:
    """Create the MySQL database if it does not exist yet (dev convenience)."""
    server_engine = create_engine(settings.server_url, isolation_level="AUTOCOMMIT")
    with server_engine.connect() as conn:
        conn.execute(
            text(
                f"CREATE DATABASE IF NOT EXISTS `{settings.DB_NAME}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            )
        )
    server_engine.dispose()


engine = create_engine(settings.database_url, pool_pre_ping=True, pool_recycle=3600)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def add_missing_columns(bind=None) -> None:
    """Add columns that exist in the models but not yet in the MySQL tables."""
    bind = bind or engine
    inspector = inspect(bind)
    with bind.begin() as conn:
        for table in Base.metadata.sorted_tables:
            if not inspector.has_table(table.name):
                continue
            existing = {c["name"] for c in inspector.get_columns(table.name)}
            for col in table.columns:
                if col.name in existing:
                    continue
                col_type = col.type.compile(dialect=bind.dialect)
                default = ""
                arg = getattr(col.server_default, "arg", None)
                if isinstance(arg, str):
                    default = f" DEFAULT '{arg}'"
                elif hasattr(arg, "text"):
                    default = f" DEFAULT {arg.text}"
                conn.execute(text(f"ALTER TABLE `{table.name}` ADD COLUMN `{col.name}` {col_type} NULL{default}"))