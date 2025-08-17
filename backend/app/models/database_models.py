from pydantic import BaseModel, Field
from typing import List, Optional

class DatabaseInfo(BaseModel):
    name: str
    size: str
    collation: str
    ctype: str

class DatabaseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=63, description="Database name")

class DatabaseResponse(BaseModel):
    success: bool
    message: str
    database: Optional[str] = None

class DatabaseListResponse(BaseModel):
    databases: List[DatabaseInfo]
    count: int
