from fastapi import FastAPI


##Application API using (router)----- Importing from routes folder
from app.routers.products import router as products_router
from app.routers.customers import router as customers_router

app = FastAPI(
    title="Billing API",
    description="Billing and WhatsApp Invoice Management System",
    version="1.0.0",
)


##Using Imported router
app.include_router(products_router)
app.include_router(customers_router)


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "message": "Billing API is running",
    }