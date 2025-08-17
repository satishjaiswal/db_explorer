from fastapi import APIRouter, HTTPException, status
from datetime import datetime
from app.database import db_manager
from app.models.query_models import QueryRequest, QueryResponse, HealthResponse

router = APIRouter(prefix="/api/v1", tags=["queries"])

@router.post("/databases/{database_name}/query", response_model=QueryResponse)
async def execute_query(database_name: str, query_request: QueryRequest):
    """Execute a custom SQL query on a specific database"""
    try:
        result = await db_manager.execute_custom_query(database_name, query_request.query)
        
        if result.get("error"):
            return QueryResponse(
                success=False,
                query_type="ERROR",
                error=result["error"]
            )
        
        if result["query_type"] == "SELECT":
            return QueryResponse(
                success=True,
                query_type=result["query_type"],
                data=result["data"],
                row_count=result["row_count"]
            )
        else:
            return QueryResponse(
                success=True,
                query_type=result["query_type"],
                message=result["message"]
            )
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error executing query: {str(e)}"
        )

@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Health check endpoint"""
    try:
        # Test database connection
        await db_manager.get_databases()
        database_connected = True
    except Exception:
        database_connected = False
    
    return HealthResponse(
        status="healthy" if database_connected else "unhealthy",
        database_connected=database_connected,
        timestamp=datetime.utcnow().isoformat()
    )
