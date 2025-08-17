from fastapi import APIRouter, HTTPException, status
from typing import List
from app.database import db_manager
from app.models.database_models import (
    DatabaseInfo, 
    DatabaseCreate, 
    DatabaseResponse, 
    DatabaseListResponse
)

router = APIRouter(prefix="/api/v1/databases", tags=["databases"])

@router.get("/", response_model=DatabaseListResponse)
async def get_databases():
    """Get list of all databases"""
    try:
        databases = await db_manager.get_databases()
        return DatabaseListResponse(
            databases=[DatabaseInfo(**db) for db in databases],
            count=len(databases)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve databases: {str(e)}"
        )

@router.post("/", response_model=DatabaseResponse)
async def create_database(database: DatabaseCreate):
    """Create a new database"""
    try:
        success = await db_manager.create_database(database.name)
        if success:
            return DatabaseResponse(
                success=True,
                message=f"Database '{database.name}' created successfully",
                database=database.name
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to create database '{database.name}'"
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating database: {str(e)}"
        )

@router.delete("/{database_name}", response_model=DatabaseResponse)
async def delete_database(database_name: str):
    """Delete a database"""
    try:
        success = await db_manager.drop_database(database_name)
        if success:
            return DatabaseResponse(
                success=True,
                message=f"Database '{database_name}' deleted successfully",
                database=database_name
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to delete database '{database_name}'"
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting database: {str(e)}"
        )
