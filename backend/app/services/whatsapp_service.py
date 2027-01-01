from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Optional

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.integrations.whatsapp.client import whatsapp_client
from app.models.invoice import Invoice
from app.models.whatsapp_log import WhatsAppLog
from app.pdf.invoice_pdf import generate_invoice_pdf
from app.services.business_setting_service import get_or_create_settings


def get_whatsapp_status() -> Dict[str, Any]:
    """Retrieve the current connection and QR status of the WhatsApp microservice."""
    return whatsapp_client.get_status()


def send_invoice_via_whatsapp(
    db: Session,
    invoice_id: int,
    phone_override: Optional[str] = None,
    caption: Optional[str] = None,
    force_resend: bool = False,
) -> Dict[str, Any]:
    """
    Generate (if needed) and send an invoice PDF to the customer's WhatsApp number.
    Logs delivery status and message IDs in the database.
    """
    # 1. Fetch invoice with relationships
    invoice = db.scalar(
        select(Invoice)
        .options(
            selectinload(Invoice.customer),
            selectinload(Invoice.items).selectinload(
                __import__(
                    "app.models.invoice_item",
                    fromlist=["InvoiceItem"],
                ).InvoiceItem.product
            ),
        )
        .where(Invoice.id == invoice_id)
    )

    if not invoice:
        return {
            "success": False,
            "error": f"Invoice with ID {invoice_id} not found.",
        }

    # 2. Determine recipient WhatsApp number
    target_phone = phone_override
    if not target_phone and invoice.customer:
        target_phone = invoice.customer.whatsapp_number or invoice.customer.phone

    if not target_phone:
        return {
            "success": False,
            "error": "No WhatsApp number found for this customer. Please provide a phone number.",
        }

    # 3. Check for recent successful duplicate send (unless forced)
    if not force_resend:
        recent_log = db.scalar(
            select(WhatsAppLog)
            .where(
                WhatsAppLog.invoice_id == invoice.id,
                WhatsAppLog.status == "sent",
            )
            .order_by(WhatsAppLog.id.desc())
        )
        if recent_log:
            # Check if sent in the last 2 minutes
            time_diff = (datetime.utcnow() - (recent_log.sent_at or recent_log.created_at)).total_seconds()
            if time_diff < 120:
                return {
                    "success": True,
                    "already_sent": True,
                    "message": "Invoice was already sent to customer recently. Use force_resend=True to bypass.",
                    "message_id": recent_log.provider_message_id,
                    "phone": recent_log.phone,
                }

    # 4. Ensure PDF exists on disk
    pdf_path = None
    if invoice.pdf_path and Path(invoice.pdf_path).exists():
        pdf_path = Path(invoice.pdf_path)
    else:
        business_settings = get_or_create_settings(db)
        pdf_path = generate_invoice_pdf(invoice, business_settings)
        invoice.pdf_path = str(pdf_path)
        db.commit()

    # 5. Prepare default caption if none supplied
    if not caption:
        customer_name = invoice.customer.name if invoice.customer else "Valued Customer"
        caption = (
            f"Dear {customer_name},\n"
            f"Thank you for your business! Please find attached your invoice {invoice.invoice_number} "
            f"for ₹{invoice.total:,.2f}.\n\n"
            f"Status: {invoice.payment_status.upper()}"
        )

    # 6. Create initial WhatsApp log entry
    log_entry = WhatsAppLog(
        invoice_id=invoice.id,
        customer_id=invoice.customer_id,
        phone=str(target_phone),
        message_type="invoice",
        status="pending",
    )
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)

    # 7. Dispatch document via WhatsApp Client
    filename = f"Invoice_{invoice.invoice_number}.pdf"
    send_result = whatsapp_client.send_document(
        phone=target_phone,
        file_path=pdf_path,
        filename=filename,
        caption=caption,
    )

    # 8. Record outcome in WhatsApp log
    if send_result.get("success"):
        log_entry.status = "sent"
        log_entry.provider_message_id = send_result.get("message_id")
        log_entry.sent_at = datetime.utcnow()
        log_entry.error_message = None
        db.commit()
        return {
            "success": True,
            "message": "Invoice PDF sent successfully via WhatsApp",
            "invoice_id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "phone": target_phone,
            "message_id": send_result.get("message_id"),
            "pdf_path": str(pdf_path),
        }
    else:
        log_entry.status = "failed"
        log_entry.error_message = send_result.get("error", "Unknown error")
        db.commit()
        return {
            "success": False,
            "error": send_result.get("error", "Failed to send invoice PDF via WhatsApp"),
            "invoice_id": invoice.id,
            "invoice_number": invoice.invoice_number,
            "phone": target_phone,
            "pdf_path": str(pdf_path),
        }


def send_test_message(phone: str, message: str) -> Dict[str, Any]:
    """Send a test plain text message."""
    return whatsapp_client.send_text(phone=phone, message=message)
