
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.database import engine

from app.routers.auth import router as auth_router
from app.routers.products import router as products_router
from app.routers.customers import router as customers_router
from app.routers.settings import router as settings_router
from app.routers.invoices import router as invoices_router
from app.routers.whatsapp import router as whatsapp_router

app = FastAPI(
    title="WebTern Billing API",
    description="Billing and WhatsApp Invoice Management System",
    version="1.0.0",
)

# Allow the local React/Vite frontend to access FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(products_router)
app.include_router(customers_router)
app.include_router(settings_router)
app.include_router(invoices_router)
app.include_router(whatsapp_router)


@app.on_event("startup")
def ensure_columns():
    try:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE customers ADD COLUMN IF NOT EXISTS dob VARCHAR(20)"))
    except Exception:
        pass


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "message": "WebTern Billing API is running",
    }
