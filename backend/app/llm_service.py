import httpx
import json
import asyncio
import sqlparse
from typing import Dict, List, Optional, Any
from app.config import settings
from app.database import db_manager

class LLMService:
    """Service for handling LLM interactions for natural language to SQL conversion"""
    
    # Comprehensive model catalog with metadata
    SUPPORTED_MODELS = {
        # Specialized Text→SQL Models
        "sqlcoder": {
            "name": "SQLCoder 15B",
            "category": "text2sql_specialist",
            "size": "15B",
            "description": "Specialized for natural language to SQL conversion",
            "hardware": "GPU recommended",
            "ollama_name": "sqlcoder",
            "license": "CC-BY-SA 4.0"
        },
        "sqlcoder:7b": {
            "name": "SQLCoder 7B-2",
            "category": "text2sql_specialist", 
            "size": "7B",
            "description": "CPU-friendly SQL specialist model",
            "hardware": "CPU/Mac friendly",
            "ollama_name": "sqlcoder:7b",
            "license": "CC-BY-SA 4.0"
        },
        "nsql:6b": {
            "name": "Numbers Station NSQL 6B",
            "category": "text2sql_specialist",
            "size": "6B", 
            "description": "Lightweight text-to-SQL model",
            "hardware": "CPU friendly",
            "ollama_name": "nsql:6b",
            "license": "Apache 2.0"
        },
        
        # General Code Models with Strong SQL
        "qwen2.5-coder:7b": {
            "name": "Qwen2.5-Coder 7B",
            "category": "general_coder",
            "size": "7B",
            "description": "Excellent general coder with strong SQL capabilities",
            "hardware": "CPU/GPU balanced",
            "ollama_name": "qwen2.5-coder:7b",
            "license": "Apache 2.0"
        },
        "qwen2.5-coder:14b": {
            "name": "Qwen2.5-Coder 14B", 
            "category": "general_coder",
            "size": "14B",
            "description": "Larger Qwen coder with enhanced reasoning",
            "hardware": "GPU recommended",
            "ollama_name": "qwen2.5-coder:14b",
            "license": "Apache 2.0"
        },
        "qwen2.5-coder:32b": {
            "name": "Qwen2.5-Coder 32B",
            "category": "general_coder", 
            "size": "32B",
            "description": "High-performance coder for complex queries",
            "hardware": "High-end GPU required",
            "ollama_name": "qwen2.5-coder:32b",
            "license": "Apache 2.0"
        },
        "gemma2:9b": {
            "name": "Gemma 2 9B Instruct",
            "category": "general_coder",
            "size": "9B",
            "description": "Efficient Google model with good SQL support",
            "hardware": "CPU/GPU balanced",
            "ollama_name": "gemma2:9b",
            "license": "Gemma Terms"
        },
        "deepseek-coder-v2:16b": {
            "name": "DeepSeek-Coder-V2 16B",
            "category": "general_coder",
            "size": "16B", 
            "description": "Top-tier code model with excellent SQL generation",
            "hardware": "GPU recommended",
            "ollama_name": "deepseek-coder-v2:16b",
            "license": "DeepSeek License"
        },
        
        # Heavy-Hitter Options
        "llama3.1:8b": {
            "name": "Llama 3.1 8B Instruct",
            "category": "heavy_hitter",
            "size": "8B",
            "description": "Strong generalist with robust SQL capabilities",
            "hardware": "GPU recommended", 
            "ollama_name": "llama3.1:8b",
            "license": "Llama 3.1 License"
        },
        "llama3.1:70b": {
            "name": "Llama 3.1 70B Instruct",
            "category": "heavy_hitter",
            "size": "70B",
            "description": "Maximum quality for complex SQL generation",
            "hardware": "High-end GPU server",
            "ollama_name": "llama3.1:70b", 
            "license": "Llama 3.1 License"
        },
        "deepseek-coder-v2": {
            "name": "DeepSeek-Coder-V2 Full",
            "category": "heavy_hitter",
            "size": "236B",
            "description": "Ultimate code generation model",
            "hardware": "Enterprise GPU cluster",
            "ollama_name": "deepseek-coder-v2",
            "license": "DeepSeek License"
        }
    }
    
    def __init__(self):
        self.client = httpx.AsyncClient(timeout=settings.llm_timeout)
        self.current_model = settings.default_llm_model
        
    async def check_ollama_connection(self) -> bool:
        """Check if Ollama is running and accessible"""
        try:
            response = await self.client.get(f"{settings.ollama_host}/api/tags")
            return response.status_code == 200
        except Exception:
            return False
    
    async def get_available_models(self) -> List[Dict[str, Any]]:
        """Get list of available models from Ollama"""
        try:
            response = await self.client.get(f"{settings.ollama_host}/api/tags")
            if response.status_code == 200:
                data = response.json()
                available_models = []
                
                for model in data.get("models", []):
                    model_name = model["name"].split(":")[0]
                    full_name = model["name"]
                    
                    # Check if we have metadata for this model
                    if full_name in self.SUPPORTED_MODELS:
                        model_info = self.SUPPORTED_MODELS[full_name].copy()
                        model_info["available"] = True
                        model_info["ollama_name"] = full_name
                        available_models.append(model_info)
                    elif model_name in self.SUPPORTED_MODELS:
                        model_info = self.SUPPORTED_MODELS[model_name].copy()
                        model_info["available"] = True
                        model_info["ollama_name"] = full_name
                        available_models.append(model_info)
                    else:
                        # Unknown model, add basic info
                        available_models.append({
                            "name": full_name,
                            "category": "unknown",
                            "size": "Unknown",
                            "description": "Custom or unknown model",
                            "hardware": "Unknown",
                            "ollama_name": full_name,
                            "available": True,
                            "license": "Unknown"
                        })
                
                return available_models
            return []
        except Exception as e:
            print(f"Error getting available models: {e}")
            return []
    
    async def get_recommended_models(self) -> List[Dict[str, Any]]:
        """Get recommended models for installation"""
        recommendations = []
        
        # Add top recommendations from each category
        top_picks = [
            "sqlcoder:7b",  # Best CPU-friendly specialist
            "qwen2.5-coder:7b",  # Best general coder
            "gemma2:9b",  # Fast and efficient
            "llama3.1:8b"  # Strong generalist
        ]
        
        for model_key in top_picks:
            if model_key in self.SUPPORTED_MODELS:
                model_info = self.SUPPORTED_MODELS[model_key].copy()
                model_info["recommended"] = True
                model_info["available"] = False  # Will be updated by get_available_models
                recommendations.append(model_info)
        
        return recommendations
    
    async def install_model(self, model_name: str) -> Dict[str, Any]:
        """Install a model via Ollama"""
        try:
            # Start the pull process
            response = await self.client.post(
                f"{settings.ollama_host}/api/pull",
                json={"name": model_name},
                timeout=300  # 5 minutes for model download
            )
            
            if response.status_code == 200:
                return {"success": True, "message": f"Model {model_name} installed successfully"}
            else:
                return {"success": False, "message": f"Failed to install model: {response.text}"}
                
        except Exception as e:
            return {"success": False, "message": f"Error installing model: {str(e)}"}
    
    def build_schema_context(self, database_name: str, tables_info: List[Dict]) -> str:
        """Build schema context for the LLM"""
        schema_parts = [
            f"-- Database: {database_name}",
            "-- Available tables and their schemas:",
            ""
        ]
        
        for table in tables_info:
            table_name = table["name"]
            schema_parts.append(f"-- Table: {table_name}")
            
            # Add column information if available
            if "columns" in table:
                schema_parts.append(f"CREATE TABLE {table_name} (")
                column_defs = []
                for col in table["columns"]:
                    col_def = f"  {col['column_name']} {col['data_type']}"
                    if col.get('is_nullable') == 'NO':
                        col_def += " NOT NULL"
                    column_defs.append(col_def)
                schema_parts.append(",\n".join(column_defs))
                schema_parts.append(");")
            schema_parts.append("")
        
        return "\n".join(schema_parts)
    
    def build_prompt(self, natural_language: str, schema_context: str, model_category: str) -> str:
        """Build optimized prompt based on model category"""
        
        base_instructions = """You are a SQL expert. Convert the natural language question to a valid PostgreSQL SELECT query.

IMPORTANT RULES:
1. Only generate SELECT statements - no INSERT, UPDATE, DELETE, DROP, CREATE, etc.
2. Use proper PostgreSQL syntax
3. Include appropriate JOINs when querying multiple tables
4. Use meaningful aliases for tables
5. Return ONLY the SQL query, no explanations or markdown formatting
6. Ensure the query is syntactically correct"""

        if model_category == "text2sql_specialist":
            # Specialized models need minimal prompting
            prompt = f"""{base_instructions}

Schema:
{schema_context}

Question: {natural_language}

SQL Query:"""
        
        elif model_category == "general_coder":
            # General coders need more structured prompting
            prompt = f"""{base_instructions}

Database Schema:
{schema_context}

Task: Convert this natural language question into a PostgreSQL SELECT query.

Question: "{natural_language}"

Generate only the SQL query:"""
        
        else:  # heavy_hitter or unknown
            # Heavy hitters can handle more complex prompting
            prompt = f"""{base_instructions}

You have access to the following database schema:

{schema_context}

Please convert this natural language question into an efficient PostgreSQL SELECT query:

"{natural_language}"

Requirements:
- Use appropriate table joins if multiple tables are involved
- Apply proper filtering and sorting as implied by the question
- Use PostgreSQL-specific functions when beneficial
- Optimize for readability and performance

SQL Query:"""
        
        return prompt
    
    def validate_sql(self, sql: str) -> Dict[str, Any]:
        """Validate and clean the generated SQL"""
        try:
            # Parse the SQL
            parsed = sqlparse.parse(sql.strip())
            
            if not parsed:
                return {"valid": False, "error": "Empty or invalid SQL"}
            
            # Get the first statement
            statement = parsed[0]
            
            # Check if it's a SELECT statement
            first_token = None
            for token in statement.flatten():
                if token.value.upper().strip() and not token.is_whitespace:
                    first_token = token.value.upper().strip()
                    break
            
            if first_token != "SELECT":
                return {"valid": False, "error": "Only SELECT statements are allowed"}
            
            # Format the SQL
            formatted_sql = sqlparse.format(
                sql.strip(),
                reindent=True,
                keyword_case='upper',
                identifier_case='lower'
            )
            
            return {
                "valid": True,
                "sql": formatted_sql,
                "original": sql.strip()
            }
            
        except Exception as e:
            return {"valid": False, "error": f"SQL parsing error: {str(e)}"}
    
    async def generate_sql(self, natural_language: str, database_name: str, model_name: Optional[str] = None) -> Dict[str, Any]:
        """Generate SQL from natural language"""
        
        if not settings.llm_enabled:
            return {"success": False, "error": "LLM service is disabled"}
        
        # Check Ollama connection
        if not await self.check_ollama_connection():
            return {"success": False, "error": "Ollama is not running or accessible"}
        
        # Use provided model or default
        model_to_use = model_name or self.current_model
        
        try:
            # Get schema context
            tables = await db_manager.get_tables(database_name)
            
            # Enhance tables with column information
            enhanced_tables = []
            for table in tables:
                table_info = table.copy()
                try:
                    columns = await db_manager.get_table_schema(database_name, table["name"])
                    table_info["columns"] = columns
                except Exception:
                    pass  # Skip if we can't get schema
                enhanced_tables.append(table_info)
            
            schema_context = self.build_schema_context(database_name, enhanced_tables)
            
            # Determine model category
            model_category = "general_coder"  # default
            if model_to_use in self.SUPPORTED_MODELS:
                model_category = self.SUPPORTED_MODELS[model_to_use]["category"]
            
            # Build prompt
            prompt = self.build_prompt(natural_language, schema_context, model_category)
            
            # Call Ollama
            response = await self.client.post(
                f"{settings.ollama_host}/api/generate",
                json={
                    "model": model_to_use,
                    "prompt": prompt,
                    "stream": False,
                    "options": {
                        "temperature": 0.1,  # Low temperature for consistent SQL
                        "top_p": 0.9,
                        "num_predict": settings.llm_max_tokens
                    }
                }
            )
            
            if response.status_code != 200:
                return {"success": False, "error": f"LLM request failed: {response.text}"}
            
            result = response.json()
            generated_sql = result.get("response", "").strip()
            
            if not generated_sql:
                return {"success": False, "error": "LLM returned empty response"}
            
            # Clean up the response (remove markdown formatting if present)
            if generated_sql.startswith("```sql"):
                generated_sql = generated_sql[6:]
            if generated_sql.startswith("```"):
                generated_sql = generated_sql[3:]
            if generated_sql.endswith("```"):
                generated_sql = generated_sql[:-3]
            
            generated_sql = generated_sql.strip()
            
            # Validate the SQL
            validation = self.validate_sql(generated_sql)
            
            if not validation["valid"]:
                return {
                    "success": False, 
                    "error": f"Generated invalid SQL: {validation['error']}",
                    "raw_response": generated_sql
                }
            
            return {
                "success": True,
                "sql": validation["sql"],
                "original_sql": validation["original"],
                "model_used": model_to_use,
                "natural_language": natural_language,
                "explanation": f"Generated using {model_to_use}"
            }
            
        except Exception as e:
            return {"success": False, "error": f"Error generating SQL: {str(e)}"}
    
    async def close(self):
        """Close the HTTP client"""
        await self.client.aclose()

# Global LLM service instance
llm_service = LLMService()
