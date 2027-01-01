from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.customer import Customer
from app.models.invoice import Invoice
from app.models.invoice_item import InvoiceItem
from app.models.payment import Payment
from app.models.product import Product
from app.models.stock_movement import StockMovement
from app.models.business_setting import BusinessSetting

from app.schemas.invoice import InvoiceCreate


def get_tax_percent(db: Session) -> Decimal:
    setting = db.scalar(
        select(BusinessSetting).limit(1)
    )

    if not setting:
        return Decimal("0")

    return Decimal(str(setting.tax_percent))


def create_invoice(
    db: Session,
    invoice_data: InvoiceCreate,
) -> Invoice:

    # -----------------------------------
    # 1. Validate customer
    # -----------------------------------

    if invoice_data.customer_id is not None:

        customer = db.get(
            Customer,
            invoice_data.customer_id,
        )

        if not customer:
            raise HTTPException(
                status_code=404,
                detail="Customer not found",
            )

    # -----------------------------------
    # 2. Generate invoice number
    # -----------------------------------

    last_invoice = db.scalar(
        select(Invoice)
        .order_by(Invoice.id.desc())
        .limit(1)
    )

    next_id = (
        last_invoice.id + 1
        if last_invoice
        else 1
    )

    invoice_number = f"INV-{next_id:06d}"

    # -----------------------------------
    # 3. Get GST / Tax percentage
    # -----------------------------------

    tax_percent = get_tax_percent(db)

    # -----------------------------------
    # 4. Validate products + calculate
    # -----------------------------------

    subtotal = Decimal("0")

    invoice_items_data = []

    # Track total quantity for each product
    requested_quantities = {}

    for item_data in invoice_data.items:

        requested_quantities[item_data.product_id] = (
            requested_quantities.get(
                item_data.product_id,
                0,
            )
            + item_data.quantity
        )

    # -----------------------------------
    # 5. Fetch and validate products
    # -----------------------------------

    products = {}

    for product_id in requested_quantities:

        product = db.scalar(
            select(Product).where(
                Product.id == product_id,
                Product.is_active.is_(True),
            )
        )

        if not product:
            raise HTTPException(
                status_code=404,
                detail=f"Product {product_id} not found",
            )

        required_quantity = requested_quantities[
            product_id
        ]

        if product.stock_quantity < required_quantity:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Insufficient stock for "
                    f"{product.name}. "
                    f"Available: "
                    f"{product.stock_quantity}"
                ),
            )

        products[product_id] = product

    # -----------------------------------
    # 6. Calculate invoice items
    # -----------------------------------

    for item_data in invoice_data.items:

        product = products[item_data.product_id]

        unit_price = Decimal(
            str(product.selling_price)
        )

        quantity = item_data.quantity

        item_discount = item_data.discount

        gross_amount = (
            unit_price * quantity
        )

        line_total = (
            gross_amount - item_discount
        )

        if line_total < 0:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Discount cannot exceed "
                    f"item total for "
                    f"{product.name}"
                ),
            )

        subtotal += line_total

        invoice_items_data.append(
            {
                "product": product,
                "product_name_snapshot": product.name,
                "unit_price": unit_price,
                "quantity": quantity,
                "discount": item_discount,
                "line_total": line_total,
            }
        )

    # -----------------------------------
    # 7. Invoice discount
    # -----------------------------------

    invoice_discount = invoice_data.discount

    if invoice_discount > subtotal:
        raise HTTPException(
            status_code=400,
            detail=(
                "Invoice discount cannot "
                "exceed subtotal"
            ),
        )

    taxable_amount = (
        subtotal - invoice_discount
    )

    # -----------------------------------
    # 8. Calculate GST
    # -----------------------------------

    tax = (
        taxable_amount
        * tax_percent
        / Decimal("100")
    )

    tax = tax.quantize(
        Decimal("0.01")
    )

    # -----------------------------------
    # 9. Grand total
    # -----------------------------------

    total = (
        taxable_amount + tax
    ).quantize(
        Decimal("0.01")
    )

    # -----------------------------------
    # 10. Create invoice
    # -----------------------------------

    invoice = Invoice(
        invoice_number=invoice_number,
        customer_id=invoice_data.customer_id,
        subtotal=subtotal,
        discount=invoice_discount,
        tax_percent=tax_percent,
        tax=tax,
        total=total,
        payment_status="pending",
        payment_method=None,
        notes=invoice_data.notes,
    )

    db.add(invoice)

    db.flush()

    # -----------------------------------
    # 11. Create invoice items
    # -----------------------------------

    for item in invoice_items_data:

        product = item["product"]

        invoice_item = InvoiceItem(
            invoice_id=invoice.id,
            product_id=product.id,
            product_name_snapshot=(
                item["product_name_snapshot"]
            ),
            unit_price=item["unit_price"],
            quantity=item["quantity"],
            tax=Decimal("0"),
            discount=item["discount"],
            line_total=item["line_total"],
        )

        db.add(invoice_item)

        # -----------------------------------
        # 12. Deduct stock
        # -----------------------------------

        product.stock_quantity -= (
            item["quantity"]
        )

        # -----------------------------------
        # 13. Stock movement
        # -----------------------------------

        stock_movement = StockMovement(
            product_id=product.id,
            movement_type="sale",
            quantity=-item["quantity"],
            reference_type="invoice",
            reference_id=invoice.id,
            notes=(
                f"Stock deducted for "
                f"{invoice.invoice_number}"
            ),
        )

        db.add(stock_movement)

    # -----------------------------------
    # 14. Payment
    # -----------------------------------

    if invoice_data.payment:

        payment_data = invoice_data.payment

        if payment_data.amount > total:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Payment amount cannot "
                    "exceed invoice total"
                ),
            )

        payment = Payment(
            invoice_id=invoice.id,
            amount=payment_data.amount,
            payment_method=(
                payment_data.payment_method
            ),
            payment_reference=(
                payment_data.payment_reference
            ),
            notes=payment_data.notes,
        )

        db.add(payment)

        invoice.payment_method = (
            payment_data.payment_method
        )

        if payment_data.amount == total:

            invoice.payment_status = "paid"

        else:

            invoice.payment_status = "partial"

    # -----------------------------------
    # 15. Commit everything together
    # -----------------------------------

    db.commit()

    db.refresh(invoice)

    return invoice