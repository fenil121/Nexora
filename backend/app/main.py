from fastapi import FastAPI
from app.db.database import engine, Base
# Models import

from app.routers import auth , admin

app = FastAPI()

# Database tables create
Base.metadata.create_all(bind=engine)

# Routers
app.include_router(auth.router)
app.include_router(admin.router)

@app.get("/")
def home():
    return {"message": "Welcome to Nexora"}