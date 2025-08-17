import asyncpg
import asyncio
from typing import List, Dict, Any, Optional
from contextlib import asynccontextmanager
from app.config import settings

class DatabaseManager:
    def __init__(self):
        self.pool = None
    
    async def create_pool(self):
        """Create connection pool to PostgreSQL"""
        try:
            self.pool = await asyncpg.create_pool(
                host=settings.postgres_host,
                port=settings.postgres_port,
                user=settings.postgres_user,
                password=settings.postgres_password,
                database=settings.postgres_db,
                min_size=1,
                max_size=10
            )
            print(f"Connected to PostgreSQL at {settings.postgres_host}:{settings.postgres_port}")
        except Exception as e:
            print(f"Failed to connect to PostgreSQL: {e}")
            raise
    
    async def close_pool(self):
        """Close connection pool"""
        if self.pool:
            await self.pool.close()
    
    @asynccontextmanager
    async def get_connection(self):
        """Get database connection from pool"""
        if not self.pool:
            await self.create_pool()
        
        async with self.pool.acquire() as connection:
            yield connection
    
    async def execute_query(self, query: str, *args) -> List[Dict[str, Any]]:
        """Execute a SELECT query and return results as list of dictionaries"""
        async with self.get_connection() as conn:
            rows = await conn.fetch(query, *args)
            return [dict(row) for row in rows]
    
    async def execute_command(self, command: str, *args) -> str:
        """Execute a command (INSERT, UPDATE, DELETE, CREATE, etc.)"""
        async with self.get_connection() as conn:
            result = await conn.execute(command, *args)
            return result
    
    async def get_databases(self) -> List[Dict[str, Any]]:
        """Get list of all databases"""
        query = """
        SELECT datname as name, 
               pg_size_pretty(pg_database_size(datname)) as size,
               datcollate as collation,
               datctype as ctype
        FROM pg_database 
        WHERE datistemplate = false
        ORDER BY datname;
        """
        return await self.execute_query(query)
    
    async def create_database(self, db_name: str) -> bool:
        """Create a new database"""
        try:
            # Use a direct connection to postgres database for creating new databases
            conn = await asyncpg.connect(
                host=settings.postgres_host,
                port=settings.postgres_port,
                user=settings.postgres_user,
                password=settings.postgres_password,
                database='postgres'
            )
            await conn.execute(f'CREATE DATABASE "{db_name}"')
            await conn.close()
            return True
        except Exception as e:
            print(f"Error creating database {db_name}: {e}")
            return False
    
    async def drop_database(self, db_name: str) -> bool:
        """Drop a database"""
        try:
            conn = await asyncpg.connect(
                host=settings.postgres_host,
                port=settings.postgres_port,
                user=settings.postgres_user,
                password=settings.postgres_password,
                database='postgres'
            )
            # Terminate connections to the database before dropping
            await conn.execute(f"""
                SELECT pg_terminate_backend(pid)
                FROM pg_stat_activity
                WHERE datname = '{db_name}' AND pid <> pg_backend_pid()
            """)
            await conn.execute(f'DROP DATABASE IF EXISTS "{db_name}"')
            await conn.close()
            return True
        except Exception as e:
            print(f"Error dropping database {db_name}: {e}")
            return False
    
    async def get_tables(self, db_name: str) -> List[Dict[str, Any]]:
        """Get list of tables in a specific database"""
        try:
            conn = await asyncpg.connect(
                host=settings.postgres_host,
                port=settings.postgres_port,
                user=settings.postgres_user,
                password=settings.postgres_password,
                database=db_name
            )
            
            query = """
            SELECT 
                schemaname as schema,
                tablename as name,
                tableowner as owner,
                pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
            FROM pg_tables 
            WHERE schemaname NOT IN ('information_schema', 'pg_catalog')
            ORDER BY schemaname, tablename;
            """
            
            rows = await conn.fetch(query)
            await conn.close()
            return [dict(row) for row in rows]
        except Exception as e:
            print(f"Error getting tables for database {db_name}: {e}")
            return []
    
    async def get_table_schema(self, db_name: str, table_name: str) -> List[Dict[str, Any]]:
        """Get schema information for a specific table"""
        try:
            conn = await asyncpg.connect(
                host=settings.postgres_host,
                port=settings.postgres_port,
                user=settings.postgres_user,
                password=settings.postgres_password,
                database=db_name
            )
            
            query = """
            SELECT 
                column_name,
                data_type,
                is_nullable,
                column_default,
                character_maximum_length,
                numeric_precision,
                numeric_scale
            FROM information_schema.columns 
            WHERE table_name = $1
            ORDER BY ordinal_position;
            """
            
            rows = await conn.fetch(query, table_name)
            await conn.close()
            return [dict(row) for row in rows]
        except Exception as e:
            print(f"Error getting schema for table {table_name}: {e}")
            return []
    
    async def get_table_data(self, db_name: str, table_name: str, page: int = 1, page_size: int = 200) -> Dict[str, Any]:
        """Get paginated data from a table"""
        try:
            conn = await asyncpg.connect(
                host=settings.postgres_host,
                port=settings.postgres_port,
                user=settings.postgres_user,
                password=settings.postgres_password,
                database=db_name
            )
            
            # Get total count
            count_query = f'SELECT COUNT(*) FROM "{table_name}"'
            total_count = await conn.fetchval(count_query)
            
            # Get paginated data
            offset = (page - 1) * page_size
            data_query = f'SELECT * FROM "{table_name}" LIMIT $1 OFFSET $2'
            rows = await conn.fetch(data_query, page_size, offset)
            
            await conn.close()
            
            return {
                "data": [dict(row) for row in rows],
                "total_count": total_count,
                "page": page,
                "page_size": page_size,
                "total_pages": (total_count + page_size - 1) // page_size
            }
        except Exception as e:
            print(f"Error getting data from table {table_name}: {e}")
            return {"data": [], "total_count": 0, "page": page, "page_size": page_size, "total_pages": 0}
    
    async def execute_custom_query(self, db_name: str, query: str) -> Dict[str, Any]:
        """Execute a custom SQL query"""
        try:
            conn = await asyncpg.connect(
                host=settings.postgres_host,
                port=settings.postgres_port,
                user=settings.postgres_user,
                password=settings.postgres_password,
                database=db_name
            )
            
            # Check if it's a SELECT query
            query_type = query.strip().upper().split()[0]
            
            if query_type == 'SELECT':
                rows = await conn.fetch(query)
                result = {
                    "data": [dict(row) for row in rows],
                    "row_count": len(rows),
                    "query_type": "SELECT"
                }
            else:
                result_text = await conn.execute(query)
                result = {
                    "message": result_text,
                    "query_type": query_type
                }
            
            await conn.close()
            return result
        except Exception as e:
            return {"error": str(e), "query_type": "ERROR"}

# Global database manager instance
db_manager = DatabaseManager()
