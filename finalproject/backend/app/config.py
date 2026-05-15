from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite:///./app.db"
    jwt_secret_key: str = "CHANGE_ME_use_32_random_bytes"  # noqa: S105
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_hours: int = 8
    jwt_refresh_token_expire_days: int = 7
    file_storage_path: str = "./uploads"
    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "noreply@innovatepam.local"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
