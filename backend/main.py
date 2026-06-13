"""Shate2na API entrypoint.

Run from inside backend/:
    uvicorn main:app --reload --port 8000
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from models.database import Base, engine
from routers import amenities, beaches, reviews


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Idempotent table creation keeps SQLite dev frictionless;
    # Alembic remains the canonical migration path for Postgres.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Shate2na API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(beaches.router)
app.include_router(reviews.router)
app.include_router(amenities.router)


@app.get("/")
def root() -> dict[str, str]:
    return {"app": "Shate2na API", "docs": "/docs"}
