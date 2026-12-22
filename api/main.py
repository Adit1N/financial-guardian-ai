from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from api.core.config import settings
from api.core.cache import get_redis
from api.routes import shield, optimize, unified


@asynccontextmanager
async def lifespan(app: FastAPI):
    redis = await get_redis()

    if redis:
        print("Redis connected")
    else:
        print("Redis unavailable - caching disabled")

    yield

    if redis:
        await redis.close()
        print("Redis disconnected")


app = FastAPI(
    title="Financial Guardian AI",
    description=(
        "AI-powered financial scam protection "
        "and financial optimization API"
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_origin_regex=r"chrome-extension://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={
            "detail": "Internal server error",
            "error": (
                str(exc)
                if settings.DEBUG
                else "Hidden"
            ),
        },
    )


@app.get("/")
async def home():
    return {
        "app": "Financial Guardian AI",
        "status": "running",
        "modules": [
            "Shield",
            "Optimize",
        ],
    }


@app.get("/health")
async def health():
    redis_status = (
        "connected"
        if await get_redis()
        else "disconnected"
    )

    return {
        "status": "healthy",
        "service": "financial-guardian-api",
        "version": "1.0.0",
        "shield": "available",
        "optimize": "available",
        "redis": redis_status,
    }


# Existing Person B API contracts.
# Keep these paths because the Chrome extension
# and dashboard already depend on them.

app.include_router(
    shield.router,
    prefix="/shield",
    tags=["Shield"],
)

app.include_router(
    optimize.router,
    prefix="/optimize",
    tags=["Optimize"],
)


# Unified API from the team backend.
app.include_router(
    unified.router,
    prefix="/api/v1",
    tags=["Unified"],
)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "api.main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=settings.DEBUG,
    )