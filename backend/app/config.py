from typing import List
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings

class Settings:
    # PostgreSQL Configuration
    postgres_host: str = "host.docker.internal"
    postgres_port: int = 5432
    postgres_user: str = "appuser"
    postgres_password: str = "UseA$trongP@ssw0rd!"
    postgres_db: str = "appdb"
    
    # FastAPI Configuration
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    api_reload: bool = True
    
    # CORS Configuration
    cors_origins: str = "http://localhost:3000"
    
    # Pagination
    default_page_size: int = 200
    max_page_size: int = 1000
    
    # LLM Configuration
    llm_enabled: bool = True
    llm_provider: str = "ollama"
    ollama_host: str = "http://host.docker.internal:11434"
    default_llm_model: str = "llama3.1:latest"
    llm_timeout: int = 30
    llm_max_tokens: int = 2048
    
    def __init__(self):
        # Parse CORS origins
        if isinstance(self.cors_origins, str):
            self.cors_origins = [origin.strip() for origin in self.cors_origins.split(',')]
    
    @property
    def database_url(self) -> str:
        return f"postgresql://{self.postgres_user}:{self.postgres_password}@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
    
    @property
    def async_database_url(self) -> str:
        return f"postgresql+asyncpg://{self.postgres_user}:{self.postgres_password}@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"

settings = Settings()
