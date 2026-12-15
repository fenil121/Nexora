from decimal import Decimal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    REFRESH_TOKEN_EXPIRE_DAYS: int = 90
    FRONTEND_URL: str = "http://localhost:5173"
    
    
    
    SHIPPING_CHARGE: Decimal = Decimal("80.00")
    COD_HANDLING_CHARGE: Decimal = Decimal("25.00")

    DB_PASSWORD: str
    EMAIL_HOST: str = "smtp.gmail.com"
    EMAIL_PORT: int = 587
    EMAIL_USERNAME: str
    EMAIL_PASSWORD: str
    EMAIL_FROM: str


    model_config = SettingsConfigDict(env_file=".env")


settings = Settings()