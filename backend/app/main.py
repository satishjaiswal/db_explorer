from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.config import settings
from app.database import db_manager
from app.routers import databases, tables, queries, llm

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Starting up PostgreSQL Data Explorer API...")
    try:
        await db_manager.create_pool()
        print("Database connection pool created successfully")
    except Exception as e:
        print(f"Failed to create database connection pool: {e}")
    
    yield
    
    # Shutdown
    print("Shutting down PostgreSQL Data Explorer API...")
    await db_manager.close_pool()
    print("Database connection pool closed")

app = FastAPI(
    title="PostgreSQL Data Explorer API",
    description="A modern API for exploring and managing PostgreSQL databases",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(databases.router)
app.include_router(tables.router)
app.include_router(queries.router)
app.include_router(llm.router)

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "PostgreSQL Data Explorer API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/api/v1/health"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=settings.api_reload
    )
