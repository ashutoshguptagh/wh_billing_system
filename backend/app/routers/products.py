import csv
import io
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.product import Product
from app.schemas.product import (
    ProductCreate,
    ProductResponse,
    ProductUpdate,
)

router = APIRouter(
    prefix="/products",
    tags=["Products"],
)


@router.post(
    "/",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_product(
    product_data: ProductCreate,
    db: Session = Depends(get_db),
):
    existing_product = db.scalar(
        select(Product).where(Product.sku == product_data.sku)
    )

    if existing_product:
        raise HTTPException(
            status_code=400,
            detail="Product with this SKU already exists",
        )

    product = Product(**product_data.model_dump())

    db.add(product)
    db.commit()
    db.refresh(product)

    return product


@router.get(
    "/",
    response_model=list[ProductResponse],
)
def get_products(
    db: Session = Depends(get_db),
):
    products = db.scalars(
        select(Product)
        .where(Product.is_active.is_(True))
        .order_by(Product.id.desc())
    ).all()

    return products


@router.get(
    "/{product_id}",
    response_model=ProductResponse,
)
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
):
    product = db.get(Product, product_id)

    if not product or not product.is_active:
        raise HTTPException(
            status_code=404,
            detail="Product not found",
        )

    return product


@router.patch(
    "/{product_id}",
    response_model=ProductResponse,
)
def update_product(
    product_id: int,
    product_data: ProductUpdate,
    db: Session = Depends(get_db),
):
    product = db.get(Product, product_id)

    if not product or not product.is_active:
        raise HTTPException(
            status_code=404,
            detail="Product not found",
        )

    update_data = product_data.model_dump(exclude_unset=True)

    if "sku" in update_data:
        existing_product = db.scalar(
            select(Product).where(
                Product.sku == update_data["sku"],
                Product.id != product_id,
            )
        )

        if existing_product:
            raise HTTPException(
                status_code=400,
                detail="Product with this SKU already exists",
            )

    for key, value in update_data.items():
        setattr(product, key, value)

    db.commit()
    db.refresh(product)

    return product


@router.delete(
    "/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
):
    product = db.get(Product, product_id)

    if not product or not product.is_active:
        raise HTTPException(
            status_code=404,
            detail="Product not found",
        )

    # Soft delete
    product.is_active = False

    db.commit()


@router.post("/bulk-csv")
async def bulk_upload_products_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a valid .csv file")

    raw = await file.read()
    text_data = raw.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text_data))

    created = 0
    skipped: list[str] = []

    for row in reader:
        name = (row.get("name") or "").strip()
        sku = (row.get("sku") or "").strip()
        if not name or not sku:
            continue

        existing = db.scalar(select(Product).where(Product.sku == sku))
        if existing:
            skipped.append(sku)
            continue

        product = Product(
            name=name,
            sku=sku,
            category=(row.get("category") or "General").strip() or "General",
            purchase_price=float(row.get("purchase_price") or 0),
            selling_price=float(row.get("selling_price") or 0),
            stock_quantity=int(float(row.get("stock_quantity") or 0)),
        )
        db.add(product)
        created += 1

    db.commit()
    return {
        "created": created,
        "skipped": skipped,
        "message": f"Added {created} products" + (f", skipped {len(skipped)} duplicate SKUs" if skipped else ""),
    }

    return None