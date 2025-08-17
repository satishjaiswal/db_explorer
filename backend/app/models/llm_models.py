from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict

class ModelInfo(BaseModel):
    name: str
    category: str
    size: str
    description: str
    hardware: str
    ollama_name: str
    license: str
    available: bool = False
    recommended: bool = False

class AvailableModelsResponse(BaseModel):
    models: List[ModelInfo]
    ollama_connected: bool
    count: int

class RecommendedModelsResponse(BaseModel):
    models: List[ModelInfo]
    count: int

class ModelInstallRequest(BaseModel):
    model_name: str = Field(..., description="Name of the model to install")

class ModelInstallResponse(BaseModel):
    success: bool
    message: str
    model_name: Optional[str] = None

class NaturalLanguageQueryRequest(BaseModel):
    question: str = Field(..., min_length=1, description="Natural language question")
    model_name: Optional[str] = Field(None, description="Specific model to use (optional)")

class SQLGenerationResponse(BaseModel):
    success: bool
    sql: Optional[str] = None
    original_sql: Optional[str] = None
    model_used: Optional[str] = None
    natural_language: Optional[str] = None
    explanation: Optional[str] = None
    error: Optional[str] = None
    raw_response: Optional[str] = None

class LLMStatusResponse(BaseModel):
    enabled: bool
    ollama_connected: bool
    current_model: str
    available_models_count: int
    provider: str
