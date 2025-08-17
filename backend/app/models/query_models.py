from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict

class QueryRequest(BaseModel):
    query: str = Field(..., min_length=1, description="SQL query to execute")

class QueryResponse(BaseModel):
    success: bool
    query_type: str
    data: Optional[List[Dict[str, Any]]] = None
    row_count: Optional[int] = None
    message: Optional[str] = None
    error: Optional[str] = None

class HealthResponse(BaseModel):
    status: str
    database_connected: bool
    timestamp: str
