from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict

class TableInfo(BaseModel):
    schema: str
    name: str
    owner: str
    size: str

class ColumnInfo(BaseModel):
    column_name: str
    data_type: str
    is_nullable: str
    column_default: Optional[str]
    character_maximum_length: Optional[int]
    numeric_precision: Optional[int]
    numeric_scale: Optional[int]

class TableSchema(BaseModel):
    table_name: str
    columns: List[ColumnInfo]

class TableDataResponse(BaseModel):
    data: List[Dict[str, Any]]
    total_count: int
    page: int
    page_size: int
    total_pages: int

class TableListResponse(BaseModel):
    tables: List[TableInfo]
    count: int

class ColumnCreate(BaseModel):
    name: str = Field(..., min_length=1, description="Column name")
    type: str = Field(..., description="Column data type")
    nullable: bool = Field(True, description="Whether column allows NULL values")
    default: Optional[str] = Field(None, description="Default value for column")

class TableCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=63, description="Table name")
    columns: List[ColumnCreate] = Field(..., description="Column definitions")

class TableResponse(BaseModel):
    success: bool
    message: str
    table: Optional[str] = None

# ALTER TABLE Models
class ColumnAlterOperation(BaseModel):
    operation: str = Field(..., description="Operation type: add, drop, modify, rename")
    column_name: str = Field(..., description="Column name")
    new_column_name: Optional[str] = Field(None, description="New column name for rename operation")
    data_type: Optional[str] = Field(None, description="Data type for add/modify operations")
    nullable: Optional[bool] = Field(None, description="Whether column allows NULL values")
    default: Optional[str] = Field(None, description="Default value for column")
    using_expression: Optional[str] = Field(None, description="USING expression for type conversion in modify operations")

class TableAlter(BaseModel):
    operations: List[ColumnAlterOperation] = Field(..., description="List of alter operations to perform")

class AlterTableResponse(BaseModel):
    success: bool
    message: str
    table: str
    operations_performed: List[str]
