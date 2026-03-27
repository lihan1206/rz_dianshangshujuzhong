from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "电商数据中台可视化分析系统"
    database_url: str = "postgresql+psycopg://postgres:postgres@db:5432/ecom_hub"
    jwt_secret: str = "rz-delivery-secret"
    access_token_minutes: int = 720


app_cfg = Settings()

