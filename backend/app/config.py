from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All settings come from environment variables or the .env file."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""

    gemini_api_key: str = ""
    gemini_chat_model: str = "gemini-3.5-flash-lite"
    gemini_embedding_model: str = "gemini-embedding-001"
    embedding_dimensions: int = 768  # must match vector(768) in the database

    # Retell AI calling agent (free trial credit only)
    retell_api_key: str = ""
    retell_agent_id: str = ""

    admin_email_domain: str = ""
    frontend_urls: str = "http://localhost:5173"

    max_student_file_mb: int = 5
    max_rag_file_mb: int = 20

    @property
    def cors_origins(self) -> list[str]:
        return [u.strip() for u in self.frontend_urls.split(",") if u.strip()]

    @property
    def frontend_url(self) -> str:
        return self.cors_origins[0] if self.cors_origins else "http://localhost:5173"


@lru_cache
def get_settings() -> Settings:
    return Settings()
