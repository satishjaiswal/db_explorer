from fastapi import APIRouter, HTTPException, status, Query
from typing import List
from app.database import db_manager
from app.models.table_models import (
    TableInfo,
    TableListResponse,
    TableSchema,
    ColumnInfo,
    TableDataResponse,
    TableCreate,
    TableResponse,
    TableAlter,
    AlterTableResponse
)

router = APIRouter(prefix="/api/v1/databases/{database_name}/tables", tags=["tables"])

@router.get("/", response_model=TableListResponse)
async def get_tables(database_name: str):
    """Get list of tables in a database"""
    try:
        tables = await db_manager.get_tables(database_name)
        return TableListResponse(
            tables=[TableInfo(**table) for table in tables],
            count=len(tables)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve tables: {str(e)}"
        )

@router.get("/{table_name}/schema", response_model=TableSchema)
async def get_table_schema(database_name: str, table_name: str):
    """Get schema information for a table"""
    try:
        columns = await db_manager.get_table_schema(database_name, table_name)
        return TableSchema(
            table_name=table_name,
            columns=[ColumnInfo(**col) for col in columns]
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve table schema: {str(e)}"
        )

@router.get("/{table_name}/data", response_model=TableDataResponse)
async def get_table_data(
    database_name: str, 
    table_name: str,
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(200, ge=1, le=1000, description="Number of rows per page")
):
    """Get paginated data from a table"""
    try:
        result = await db_manager.get_table_data(database_name, table_name, page, page_size)
        return TableDataResponse(**result)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve table data: {str(e)}"
        )

@router.post("/", response_model=TableResponse)
async def create_table(database_name: str, table: TableCreate):
    """Create a new table"""
    try:
        # Build CREATE TABLE SQL
        columns_sql = []
        for col in table.columns:
            col_def = f'"{col.name}" {col.type}'
            if not col.nullable:
                col_def += " NOT NULL"
            if col.default and col.default.strip():
                # Handle different default value types
                if col.default.upper() in ['NULL', 'CURRENT_TIMESTAMP', 'NOW()']:
                    col_def += f" DEFAULT {col.default}"
                elif col.type.upper() in ['VARCHAR', 'TEXT', 'CHAR']:
                    col_def += f" DEFAULT '{col.default}'"
                else:
                    col_def += f" DEFAULT {col.default}"
            columns_sql.append(col_def)
        
        if not columns_sql:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least one column is required"
            )
        
        create_sql = f'CREATE TABLE "{table.name}" ({", ".join(columns_sql)})'
        
        # Execute the CREATE TABLE command
        result = await db_manager.execute_custom_query(database_name, create_sql)
        
        if result.get("error"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=result['error']
            )
        
        return TableResponse(
            success=True,
            message=f"Table '{table.name}' created successfully",
            table=table.name
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

@router.delete("/{table_name}", response_model=TableResponse)
async def delete_table(database_name: str, table_name: str):
    """Delete a table"""
    try:
        drop_sql = f'DROP TABLE IF EXISTS "{table_name}"'
        result = await db_manager.execute_custom_query(database_name, drop_sql)
        
        if result.get("error"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to delete table: {result['error']}"
            )
        
        return TableResponse(
            success=True,
            message=f"Table '{table_name}' deleted successfully",
            table=table_name
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting table: {str(e)}"
        )

@router.put("/{table_name}/alter", response_model=AlterTableResponse)
async def alter_table(database_name: str, table_name: str, alter_request: TableAlter):
    """Alter table schema (add, drop, modify, rename columns)"""
    try:
        operations_performed = []
        
        for operation in alter_request.operations:
            alter_sql = ""
            operation_desc = ""
            
            if operation.operation == "add":
                # ADD COLUMN
                if not operation.data_type:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Data type is required for add column operation"
                    )
                
                col_def = f'"{operation.column_name}" {operation.data_type}'
                if operation.nullable is False:
                    col_def += " NOT NULL"
                if operation.default and operation.default.strip():
                    if operation.default.upper() in ['NULL', 'CURRENT_TIMESTAMP', 'NOW()']:
                        col_def += f" DEFAULT {operation.default}"
                    elif operation.data_type.upper() in ['VARCHAR', 'TEXT', 'CHAR']:
                        col_def += f" DEFAULT '{operation.default}'"
                    else:
                        col_def += f" DEFAULT {operation.default}"
                
                alter_sql = f'ALTER TABLE "{table_name}" ADD COLUMN {col_def}'
                operation_desc = f"Added column '{operation.column_name}' ({operation.data_type})"
                
            elif operation.operation == "drop":
                # DROP COLUMN
                alter_sql = f'ALTER TABLE "{table_name}" DROP COLUMN IF EXISTS "{operation.column_name}"'
                operation_desc = f"Dropped column '{operation.column_name}'"
                
            elif operation.operation == "modify":
                # ALTER COLUMN TYPE
                if not operation.data_type:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Data type is required for modify column operation"
                    )
                
                # Build ALTER COLUMN TYPE with optional USING clause
                alter_sql = f'ALTER TABLE "{table_name}" ALTER COLUMN "{operation.column_name}" TYPE {operation.data_type}'
                if operation.using_expression and operation.using_expression.strip():
                    alter_sql += f' USING {operation.using_expression}'
                
                operation_desc = f"Modified column '{operation.column_name}' to type {operation.data_type}"
                if operation.using_expression:
                    operation_desc += f" using {operation.using_expression}"
                
                # Handle nullable constraint separately if specified
                if operation.nullable is not None:
                    nullable_sql = f'ALTER TABLE "{table_name}" ALTER COLUMN "{operation.column_name}" '
                    if operation.nullable:
                        nullable_sql += "DROP NOT NULL"
                        operation_desc += " (nullable)"
                    else:
                        nullable_sql += "SET NOT NULL"
                        operation_desc += " (not null)"
                    
                    # Execute nullable constraint change
                    result = await db_manager.execute_custom_query(database_name, nullable_sql)
                    if result.get("error"):
                        raise HTTPException(
                            status_code=status.HTTP_400_BAD_REQUEST,
                            detail=f"Failed to modify column constraint: {result['error']}"
                        )
                
                # Handle default value separately if specified
                if operation.default is not None:
                    if operation.default.strip():
                        if operation.default.upper() in ['NULL', 'CURRENT_TIMESTAMP', 'NOW()']:
                            default_sql = f'ALTER TABLE "{table_name}" ALTER COLUMN "{operation.column_name}" SET DEFAULT {operation.default}'
                        elif operation.data_type.upper() in ['VARCHAR', 'TEXT', 'CHAR']:
                            default_sql = f'ALTER TABLE "{table_name}" ALTER COLUMN "{operation.column_name}" SET DEFAULT \'{operation.default}\''
                        else:
                            default_sql = f'ALTER TABLE "{table_name}" ALTER COLUMN "{operation.column_name}" SET DEFAULT {operation.default}'
                    else:
                        default_sql = f'ALTER TABLE "{table_name}" ALTER COLUMN "{operation.column_name}" DROP DEFAULT'
                    
                    # Execute default value change
                    result = await db_manager.execute_custom_query(database_name, default_sql)
                    if result.get("error"):
                        raise HTTPException(
                            status_code=status.HTTP_400_BAD_REQUEST,
                            detail=f"Failed to modify column default: {result['error']}"
                        )
                
            elif operation.operation == "rename":
                # RENAME COLUMN
                if not operation.new_column_name:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="New column name is required for rename operation"
                    )
                
                alter_sql = f'ALTER TABLE "{table_name}" RENAME COLUMN "{operation.column_name}" TO "{operation.new_column_name}"'
                operation_desc = f"Renamed column '{operation.column_name}' to '{operation.new_column_name}'"
                
            else:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Unsupported operation: {operation.operation}. Supported operations: add, drop, modify, rename"
                )
            
            # Execute the ALTER TABLE command
            if alter_sql:
                result = await db_manager.execute_custom_query(database_name, alter_sql)
                if result.get("error"):
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Failed to execute operation '{operation.operation}': {result['error']}"
                    )
            
            operations_performed.append(operation_desc)
        
        return AlterTableResponse(
            success=True,
            message=f"Table '{table_name}' altered successfully",
            table=table_name,
            operations_performed=operations_performed
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error altering table: {str(e)}"
        )
