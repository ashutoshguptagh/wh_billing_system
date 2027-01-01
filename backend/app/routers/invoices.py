from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db

from app.models.invoice import Invoice

from app.schemas.invoice import InvoiceCreate

from app.services.billing_service import create_invoice

from app.services.business_setting_service import (
    get_or_create_settings,
)

from pydantic import BaseModel, Field

from app.pdf.invoice_pdf import generate_invoice_pdf
from app.services.whatsapp_service import send_invoice_via_whatsapp


router = APIRouter(
    prefix="/invoices",
    tags=["Invoices"],
)


# =========================================================
# CREATE INVOICE
# =========================================================

@router.post(
    "/",
    status_code=status.HTTP_201_CREATED,
)
def create_new_invoice(
    invoice_data: InvoiceCreate,
    db: Session = Depends(get_db),
):
    invoice = create_invoice(
        db,
        invoice_data,
    )

    return {
        "message": "Invoice created successfully",
        "invoice_id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "customer_id": invoice.customer_id,
        "customer_name": invoice.customer.name if invoice.customer else None,
        "subtotal": invoice.subtotal,
        "discount": invoice.discount,
        "tax_percent": invoice.tax_percent,
        "tax": invoice.tax,
        "total": invoice.total,
        "payment_status": invoice.payment_status,
    }


# =========================================================
# GET ALL INVOICES
# =========================================================

@router.get("/")
def get_invoices(
    db: Session = Depends(get_db),
):
    invoices = db.scalars(
        select(Invoice)
        .options(
            selectinload(Invoice.items),
            selectinload(Invoice.customer),
        )
        .order_by(Invoice.id.desc())
    ).all()

    return [
        {
            "id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "customer_id": invoice.customer_id,
            "customer_name": invoice.customer.name if invoice.customer else None,
            "customer": {
                "id": invoice.customer.id,
                "name": invoice.customer.name,
                "phone": invoice.customer.phone,
                "email": invoice.customer.email,
            } if invoice.customer else None,
            "subtotal": invoice.subtotal,
            "discount": invoice.discount,
            "tax_percent": invoice.tax_percent,
            "tax": invoice.tax,
            "total": invoice.total,
            "payment_status": invoice.payment_status,
            "payment_method": invoice.payment_method,
            "created_at": invoice.created_at,
            "items": [
                {
                    "id": item.id,
                    "product_id": item.product_id,
                    "product_name": item.product_name_snapshot,
                    "unit_price": item.unit_price,
                    "quantity": item.quantity,
                    "discount": item.discount,
                    "line_total": item.line_total,
                }
                for item in invoice.items
            ],
        }
        for invoice in invoices
    ]


# =========================================================
# GENERATE INVOICE PDF
# =========================================================

@router.get("/{invoice_id}/pdf")
def get_invoice_pdf(
    invoice_id: int,
    db: Session = Depends(get_db),
):
    # -----------------------------------------------------
    # Load invoice with all data required by PDF
    # -----------------------------------------------------

    invoice = db.scalar(
        select(Invoice)
        .options(
            selectinload(Invoice.customer),
            selectinload(Invoice.items).selectinload(
                # Product is used only when available
                # for displaying SKU in the PDF.
                # Invoice item name/price remain historical snapshots.
                __import__(
                    "app.models.invoice_item",
                    fromlist=["InvoiceItem"],
                ).InvoiceItem.product
            ),
        )
        .where(
            Invoice.id == invoice_id
        )
    )

    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found",
        )

    # -----------------------------------------------------
    # Get business settings
    # -----------------------------------------------------

    business_settings = get_or_create_settings(
        db
    )

    # -----------------------------------------------------
    # Generate PDF
    # -----------------------------------------------------

    pdf_path = generate_invoice_pdf(
        invoice,
        business_settings,
    )

    # -----------------------------------------------------
    # Save generated PDF path
    # -----------------------------------------------------

    invoice.pdf_path = str(pdf_path)

    db.commit()

    # -----------------------------------------------------
    # Return PDF
    # -----------------------------------------------------

    return FileResponse(
        path=pdf_path,
        media_type="application/pdf",
        filename=f"{invoice.invoice_number}.pdf",
    )


# =========================================================
# GET SINGLE INVOICE
# =========================================================

@router.get("/{invoice_id}")
def get_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
):
    invoice = db.scalar(
        select(Invoice)
        .options(
            selectinload(Invoice.items),
            selectinload(Invoice.customer),
        )
        .where(
            Invoice.id == invoice_id
        )
    )

    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found",
        )

    return {
        "id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "customer_id": invoice.customer_id,
        "customer_name": invoice.customer.name if invoice.customer else None,
        "customer": {
            "id": invoice.customer.id,
            "name": invoice.customer.name,
            "phone": invoice.customer.phone,
            "email": invoice.customer.email,
            "address": invoice.customer.address,
        } if invoice.customer else None,
        "subtotal": invoice.subtotal,
        "discount": invoice.discount,
        "tax_percent": invoice.tax_percent,
        "tax": invoice.tax,
        "total": invoice.total,
        "payment_status": invoice.payment_status,
        "payment_method": invoice.payment_method,
        "notes": invoice.notes,
        "created_at": invoice.created_at,
        "items": [
            {
                "id": item.id,
                "product_id": item.product_id,
                "product_name": item.product_name_snapshot,
                "unit_price": item.unit_price,
                "quantity": item.quantity,
                "discount": item.discount,
                "line_total": item.line_total,
            }
            for item in invoice.items
        ],
    }


# =========================================================
# SEND INVOICE PDF VIA WHATSAPP
# =========================================================

class SendInvoiceWhatsAppRequest(BaseModel):
    phone: str | None = Field(None, description="Optional override WhatsApp phone number")
    caption: str | None = Field(None, description="Optional custom caption")
    force_resend: bool = Field(False, description="Set True to bypass duplicate send prevention")


@router.post("/{invoice_id}/send-whatsapp")
def send_invoice_whatsapp(
    invoice_id: int,
    payload: SendInvoiceWhatsAppRequest | None = None,
    db: Session = Depends(get_db),
):
    phone = payload.phone if payload else None
    caption = payload.caption if payload else None
    force_resend = payload.force_resend if payload else False

    result = send_invoice_via_whatsapp(
        db=db,
        invoice_id=invoice_id,
        phone_override=phone,
        caption=caption,
        force_resend=force_resend,
    )

    if not result.get("success"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=result.get("error", "Failed to send invoice via WhatsApp"),
        )

    return result


# =========================================================
# CLEAR PENDING / PARTIAL PAYMENT
# =========================================================

class ClearPaymentRequest(BaseModel):
    payment_method: str = Field("Cash", description="Payment method used to clear balance")


@router.post("/{invoice_id}/pay")
def clear_invoice_payment(
    invoice_id: int,
    payload: ClearPaymentRequest,
    db: Session = Depends(get_db),
):
    invoice = db.scalar(select(Invoice).where(Invoice.id == invoice_id))
    if not invoice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invoice not found",
        )

    invoice.payment_status = "Paid"
    invoice.payment_method = payload.payment_method or invoice.payment_method or "Cash"
    db.commit()
    db.refresh(invoice)

    return {
        "id": invoice.id,
        "payment_status": invoice.payment_status,
        "payment_method": invoice.payment_method,
    }