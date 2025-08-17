from fastapi import APIRouter, HTTPException, status
from typing import List
from app.llm_service import llm_service
from app.models.llm_models import (
    AvailableModelsResponse,
    RecommendedModelsResponse,
    ModelInstallRequest,
    ModelInstallResponse,
    NaturalLanguageQueryRequest,
    SQLGenerationResponse,
    LLMStatusResponse
)

router = APIRouter(prefix="/api/v1/llm", tags=["llm"])

@router.get("/status", response_model=LLMStatusResponse)
async def get_llm_status():
    """Get LLM service status and configuration"""
    try:
        ollama_connected = await llm_service.check_ollama_connection()
        available_models = await llm_service.get_available_models()
        
        return LLMStatusResponse(
            enabled=True,  # LLM service is enabled if this endpoint is accessible
            ollama_connected=ollama_connected,
            current_model=llm_service.current_model,
            available_models_count=len(available_models),
            provider="ollama"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get LLM status: {str(e)}"
        )

@router.get("/models/available", response_model=AvailableModelsResponse)
async def get_available_models():
    """Get list of available LLM models"""
    try:
        ollama_connected = await llm_service.check_ollama_connection()
        
        if not ollama_connected:
            return AvailableModelsResponse(
                models=[],
                ollama_connected=False,
                count=0
            )
        
        models = await llm_service.get_available_models()
        
        return AvailableModelsResponse(
            models=models,
            ollama_connected=True,
            count=len(models)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve available models: {str(e)}"
        )

@router.get("/models/recommended", response_model=RecommendedModelsResponse)
async def get_recommended_models():
    """Get list of recommended LLM models for installation"""
    try:
        models = await llm_service.get_recommended_models()
        
        # Check which recommended models are already available
        available_models = await llm_service.get_available_models()
        available_names = {model["ollama_name"] for model in available_models}
        
        # Update availability status
        for model in models:
            model["available"] = model["ollama_name"] in available_names
        
        return RecommendedModelsResponse(
            models=models,
            count=len(models)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve recommended models: {str(e)}"
        )

@router.post("/models/install", response_model=ModelInstallResponse)
async def install_model(request: ModelInstallRequest):
    """Install a new LLM model via Ollama"""
    try:
        # Check if Ollama is connected
        if not await llm_service.check_ollama_connection():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Ollama is not running or accessible"
            )
        
        result = await llm_service.install_model(request.model_name)
        
        if result["success"]:
            return ModelInstallResponse(
                success=True,
                message=result["message"],
                model_name=request.model_name
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=result["message"]
            )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error installing model: {str(e)}"
        )

@router.post("/databases/{database_name}/generate-sql", response_model=SQLGenerationResponse)
async def generate_sql_from_natural_language(
    database_name: str, 
    request: NaturalLanguageQueryRequest
):
    """Generate SQL query from natural language question"""
    try:
        result = await llm_service.generate_sql(
            natural_language=request.question,
            database_name=database_name,
            model_name=request.model_name
        )
        
        if result["success"]:
            return SQLGenerationResponse(
                success=True,
                sql=result["sql"],
                original_sql=result.get("original_sql"),
                model_used=result["model_used"],
                natural_language=result["natural_language"],
                explanation=result.get("explanation")
            )
        else:
            return SQLGenerationResponse(
                success=False,
                error=result["error"],
                raw_response=result.get("raw_response")
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error generating SQL: {str(e)}"
        )

@router.get("/models/catalog")
async def get_model_catalog():
    """Get the complete catalog of supported models with metadata"""
    try:
        # Get available models to mark which ones are installed
        available_models = await llm_service.get_available_models()
        available_names = {model["ollama_name"] for model in available_models}
        
        # Organize models by category
        catalog = {
            "text2sql_specialist": [],
            "general_coder": [],
            "heavy_hitter": [],
            "unknown": []
        }
        
        for model_key, model_info in llm_service.SUPPORTED_MODELS.items():
            model_data = model_info.copy()
            model_data["available"] = model_data["ollama_name"] in available_names
            model_data["model_key"] = model_key
            
            category = model_data["category"]
            if category in catalog:
                catalog[category].append(model_data)
            else:
                catalog["unknown"].append(model_data)
        
        return {
            "catalog": catalog,
            "total_models": len(llm_service.SUPPORTED_MODELS),
            "available_count": len(available_names),
            "categories": {
                "text2sql_specialist": {
                    "name": "Text→SQL Specialists",
                    "description": "Models specifically trained for natural language to SQL conversion"
                },
                "general_coder": {
                    "name": "General Code Models",
                    "description": "Versatile coding models with strong SQL capabilities"
                },
                "heavy_hitter": {
                    "name": "Heavy-Hitter Options",
                    "description": "Large, high-performance models for complex queries"
                }
            }
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving model catalog: {str(e)}"
        )

@router.post("/models/set-default/{model_name}")
async def set_default_model(model_name: str):
    """Set the default model for SQL generation"""
    try:
        # Check if the model is available
        available_models = await llm_service.get_available_models()
        available_names = {model["ollama_name"] for model in available_models}
        
        if model_name not in available_names:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Model '{model_name}' is not available. Please install it first."
            )
        
        # Update the current model
        llm_service.current_model = model_name
        
        return {
            "success": True,
            "message": f"Default model set to '{model_name}'",
            "model_name": model_name
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error setting default model: {str(e)}"
        )

@router.get("/setup-guide")
async def get_setup_guide():
    """Get setup instructions for LLM integration"""
    return {
        "ollama_installation": {
            "description": "Install Ollama to run local LLM models",
            "steps": [
                "Visit https://ollama.ai and download Ollama for your platform",
                "Install and start Ollama",
                "Verify installation by running 'ollama --version' in terminal",
                "Ollama will run on http://localhost:11434 by default"
            ]
        },
        "recommended_first_install": {
            "model": "sqlcoder:7b",
            "reason": "Best balance of performance and resource usage for SQL generation",
            "command": "ollama pull sqlcoder:7b"
        },
        "model_categories": {
            "cpu_friendly": ["sqlcoder:7b", "qwen2.5-coder:7b", "gemma2:9b"],
            "gpu_recommended": ["sqlcoder", "qwen2.5-coder:14b", "llama3.1:8b"],
            "high_end": ["qwen2.5-coder:32b", "llama3.1:70b", "deepseek-coder-v2"]
        },
        "quick_start": [
            "Install Ollama from https://ollama.ai",
            "Run: ollama pull sqlcoder:7b",
            "Start the PostgreSQL Data Explorer",
            "Navigate to any database and try the 'Ask AI' feature"
        ]
    }
