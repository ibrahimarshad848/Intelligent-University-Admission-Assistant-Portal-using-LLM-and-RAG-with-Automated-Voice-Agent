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
    # Tried in order if the main model is retired or overloaded (comma separated).
    gemini_fallback_models: str = "gemini-flash-lite-latest,gemini-flash-latest,gemini-3.8-flash"
    gemini_embedding_model: str = "gemini-embedding-001"
    embedding_dimensions: int = 768  # must match vector(768) in the database

    # Retell AI calling agent (free trial credit only)
    retell_api_key: str = ""
    retell_agent_id: str = ""
    retell_agent_name: str = "Ayesha"  # name shown to students in the call popup
    # Optional: force a voice per language (voice ids from Retell dashboard > Voices). Empty = auto-pick
    # a female voice with a Pakistani / South Asian accent.
    retell_voice_id_ur: str = ""
    retell_voice_id_en: str = ""
    # Optional: use this Retell LLM id for calls. Empty = the backend creates/finds its own managed LLM
    # (prompt in app/services/voice_agent.py) so the dashboard never has to be opened.
    retell_llm_id: str = ""
    # Set to false to use the dashboard agent exactly as it is (old behaviour).
    retell_managed_llm: bool = True

    # Email (free): Gmail SMTP with an App Password (500 emails/day) or any other SMTP.
    # Empty = fall back to Supabase's built-in mailer (only 2 emails per hour).
    smtp_host: str = "smtp.gmail.com"
    smtp_port: int = 465
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_name: str = "Indus University Admissions"
    # Reminder email after a student used the AI chat / voice call and went quiet (minutes; 1440 = 1 day).
    reminder_delay_minutes: int = 30
    public_api_url: str = "https://indus-admission-api.vercel.app"  # used in unsubscribe links

    admin_email_domain: str = ""
    frontend_urls: str = "http://localhost:5173"

    max_student_file_mb: int = 4  # Vercel free plan: request body up to 4.5 MB
    max_rag_file_mb: int = 4  # Vercel's free plan accepts request bodies up to 4.5 MB

    @property
    def cors_origins(self) -> list[str]:
        return [u.strip() for u in self.frontend_urls.split(",") if u.strip()]

    @property
    def frontend_url(self) -> str:
        return self.cors_origins[0] if self.cors_origins else "http://localhost:5173"


@lru_cache
def get_settings() -> Settings:
    return Settings()
