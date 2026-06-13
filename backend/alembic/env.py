"""Alembic migration environment for Shate2na.

Reads the database URL from the DATABASE_URL environment variable (loaded
via python-dotenv), defaulting to the same local SQLite file the app uses,
and targets the SQLAlchemy metadata declared in models/database.py.
"""

from __future__ import annotations

import os
import sys
from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool

from alembic import context

# Make `models.database` importable regardless of where alembic is invoked
# from: insert the backend directory (parent of this file's directory) at
# the front of sys.path.
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from dotenv import load_dotenv  # noqa: E402

load_dotenv(os.path.join(BACKEND_DIR, ".env"))

from models.database import Base  # noqa: E402

# Alembic Config object — provides access to values in alembic.ini.
config = context.config

# Set up Python logging from the config file, if present.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Inject the database URL from the environment (same default as the app).
DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./shate2na.db")
# Escape '%' so ConfigParser interpolation does not choke on URL-encoded chars.
config.set_main_option("sqlalchemy.url", DATABASE_URL.replace("%", "%%"))

# Metadata for 'autogenerate' support and offline DDL rendering.
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    Configures the context with just a URL and emits DDL to the script
    output, without needing a live DBAPI connection.
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        render_as_batch=url is not None and url.startswith("sqlite"),
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode.

    Creates an Engine and associates a live connection with the context.
    """
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            render_as_batch=connection.dialect.name == "sqlite",
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
