from app.core.config import get_settings

settings = get_settings()
print(f"App name: {settings.app_name}")
print(f"App name: {settings.app_env}")
print(f"App name: {settings.groq_api_key}")