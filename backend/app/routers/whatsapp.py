from typing import Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from pathlib import Path
from sqlalchemy import select
from sqlalchemy.orm import Session
from fastapi import Depends
from fastapi.responses import FileResponse

from app.core.database import get_db
from app.models.invoice import Invoice
from app.models.customer import Customer

from app.services.whatsapp_service import (
    get_whatsapp_status,
    send_test_message,
)
from app.integrations.whatsapp.client import whatsapp_client


router = APIRouter(
    prefix="/whatsapp",
    tags=["WhatsApp"],
)


class TestTextMessageRequest(BaseModel):
    phone: str = Field(..., description="Recipient phone number with country code")
    message: str = Field(default="Hello from WH Billing System! This is a test WhatsApp message.")


class TestDocumentRequest(BaseModel):
    phone: str = Field(..., description="Recipient phone number with country code")
    caption: Optional[str] = Field(default="Test document from WH Billing System")


@router.get("/status")
def check_whatsapp_status():
    """Check whether the WhatsApp client is connected and ready."""
    return get_whatsapp_status()


@router.get("/qr")
def get_whatsapp_qr():
    """Get the latest QR code for linking devices."""
    return whatsapp_client.get_qr()


@router.post("/reset")
def reset_whatsapp_session():
    """Clear session files and force new QR generation."""
    return whatsapp_client.reset_session()


@router.post("/test-text")
def send_test_whatsapp_text(payload: TestTextMessageRequest):
    """Send a test WhatsApp text message to verify connectivity."""
    result = send_test_message(phone=payload.phone, message=payload.message)
    if not result.get("success"):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=result.get("error", "Failed to send test WhatsApp message"),
        )
    return result


@router.post("/send-invoice")
def send_invoice_whatsapp(
    payload: dict,
    db: Session = Depends(get_db),
):
    invoice_id = payload.get("invoice_id")

    if not invoice_id:
        raise HTTPException(status_code=400, detail="Invoice ID is required")

    invoice = db.get(Invoice, invoice_id)
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    customer_id = getattr(invoice, "customer_id", None)
    customer = db.get(Customer, customer_id) if customer_id else None

    if not customer:
        raise HTTPException(
            status_code=400,
            detail="Registered customer not found for this invoice",
        )

    phone = getattr(customer, "phone", None) or getattr(customer, "mobile", None)
    if not phone:
        raise HTTPException(status_code=400, detail="Customer phone number missing")

    # Use the same PDF-generation logic as your existing invoice PDF endpoint.
    # Do not pass a PDF URL or a nonexistent file path to send_document().
    raise HTTPException(
        status_code=501,
        detail="Connect this route to the existing invoice PDF generator first",
    )
