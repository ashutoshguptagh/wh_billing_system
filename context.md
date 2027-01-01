# FastAPI Billing + WhatsApp — Project Context

## 1. Project Overview

A shop/business billing system built with **FastAPI** as the backend and **Supabase PostgreSQL** as the database.

The system should make day-to-day billing simple:
- Create customer bills/invoices
- Manage products and inventory
- Track customers
- Record payments
- Generate invoice PDFs
- Send invoice PDFs/details to customers on WhatsApp
- Maintain WhatsApp delivery logs
- Provide basic reports/dashboard

The project should be designed so the backend is clean, modular, and easy to extend.

---

## 2. Confirmed Technology Stack

### Backend
- Python
- FastAPI
- Pydantic
- SQLAlchemy ORM
- PostgreSQL driver compatible with Supabase PostgreSQL

### Database
- Supabase PostgreSQL

### External Services
- WhatsApp: Evolution Go API
- PDF: server-side invoice PDF generation

### Frontend
- Separate frontend consuming FastAPI REST APIs
- Frontend technology can be selected later

---

## 3. High-Level Architecture

Frontend
    |
    | REST API
    v
FastAPI Backend
    |
    +---- Authentication / Authorization
    |
    +---- Billing Service
    |
    +---- Product & Inventory Service
    |
    +---- Customer Service
    |
    +---- Invoice/PDF Service
    |
    +---- WhatsApp Service
    |
    v
Supabase PostgreSQL

FastAPI
    |
    v
Evolution Go API
    |
    v
Customer WhatsApp

---

## 4. Core Modules

### A. Authentication
- Login
- User/session management
- Role support if needed later
- Protect private API endpoints

### B. Products & Inventory
- Create product
- Update product
- Delete/deactivate product
- Product SKU/code
- Product name
- Selling price
- Cost price (optional)
- Stock quantity
- Low-stock threshold
- Stock adjustment
- Stock movement history

### C. Customers
- Add customer
- Edit customer
- Customer name
- Phone number
- Email (optional)
- Address (optional)
- Customer purchase history

### D. Billing / POS
- Select customer
- Add products to cart
- Quantity
- Automatic subtotal calculation
- Discount
- Tax/GST support
- Grand total
- Payment status
- Payment method
- Create invoice
- Reduce inventory after successful invoice creation

### E. Invoices
- Unique invoice number
- Invoice date/time
- Customer details
- Item details
- Tax/discount
- Total
- Payment status
- PDF generation
- View/download invoice
- Resend invoice on WhatsApp

### F. WhatsApp
- Send invoice PDF
- Optional custom message
- Track request status
- Store WhatsApp message/send logs
- Retry failed sends
- Do not let a WhatsApp failure corrupt an already-created invoice

### G. Dashboard & Reports
- Today's sales
- Total invoices
- Pending payments
- Low-stock products
- Sales by date range
- Top-selling products
- Basic payment summary

---

## 5. Initial Database Schema

### users
- id
- name
- email
- password_hash / auth reference
- role
- created_at
- updated_at

### customers
- id
- name
- phone
- email
- address
- created_at
- updated_at

### products
- id
- sku
- name
- description
- selling_price
- cost_price
- stock_quantity
- low_stock_threshold
- is_active
- created_at
- updated_at

### invoices
- id
- invoice_number
- customer_id
- subtotal
- discount
- tax
- total
- payment_status
- payment_method
- notes
- pdf_path / storage reference
- created_at
- updated_at

### invoice_items
- id
- invoice_id
- product_id
- product_name_snapshot
- unit_price
- quantity
- tax
- discount
- line_total

Important: store product name and price snapshots in invoice_items so old invoices do not change when a product is later edited.

### payments
- id
- invoice_id
- amount
- payment_method
- payment_reference
- paid_at
- notes

### stock_movements
- id
- product_id
- movement_type
- quantity
- reference_type
- reference_id
- notes
- created_at

### whatsapp_logs
- id
- invoice_id
- customer_id
- phone
- message_type
- status
- provider_message_id
- error_message
- sent_at
- created_at

---

# 6. Implementation Plan

## Phase 1 — Project Setup

1. Create Git repository.
2. Create Python virtual environment.
3. Install:
   - fastapi
   - uvicorn
   - sqlalchemy
   - psycopg
   - pydantic-settings
   - python-dotenv
   - alembic
4. Create `.env`.
5. Configure Supabase PostgreSQL connection.
6. Create FastAPI application.
7. Add `/health` endpoint.
8. Add basic CORS configuration.
9. Establish project folder structure.

Suggested structure:

app/
  main.py
  core/
    config.py
    database.py
    security.py
  models/
  schemas/
  routers/
  services/
  repositories/
  utils/
  integrations/
    whatsapp/
  pdf/
  tests/

---

## Phase 2 — Database & Migrations

1. Configure SQLAlchemy.
2. Configure Alembic.
3. Create models.
4. Create initial migration.
5. Run migration against Supabase.
6. Add indexes/constraints.
7. Test CRUD operations.

Important constraints:
- Unique invoice number
- Unique SKU
- Valid positive prices/quantities
- Foreign-key relationships
- Appropriate cascading behavior
- Timestamps

---

## Phase 3 — Authentication

1. Decide whether authentication is handled by FastAPI JWT or Supabase Auth.
2. Implement login/session validation.
3. Protect business APIs.
4. Add user roles if required.

Recommended approach:
- Use **Supabase Auth** for authentication if the frontend will directly integrate with Supabase Auth.
- Keep authorization/business rules in FastAPI.

---

## Phase 4 — Products & Inventory

Implement:
- POST `/products`
- GET `/products`
- GET `/products/{id}`
- PATCH `/products/{id}`
- DELETE/deactivate `/products/{id}`
- Stock adjustment endpoint
- Stock movement history endpoint

Rules:
- Do not allow negative stock unless explicitly enabled.
- Every manual stock adjustment creates a stock movement.
- Invoice creation creates a stock-out movement.

---

## Phase 5 — Customers

Implement:
- POST `/customers`
- GET `/customers`
- GET `/customers/{id}`
- PATCH `/customers/{id}`
- Customer invoice history

Validate phone numbers because WhatsApp delivery depends on the customer phone number.

---

## Phase 6 — Billing Engine

Create a dedicated billing service rather than putting all calculations inside the router.

Billing flow:

1. Receive cart/items.
2. Fetch current products from DB.
3. Validate product availability.
4. Calculate line totals.
5. Calculate subtotal.
6. Apply discount.
7. Calculate tax/GST.
8. Calculate grand total.
9. Create invoice.
10. Create invoice items using price/name snapshots.
11. Create payment record if applicable.
12. Reduce stock.
13. Create stock movement records.
14. Commit everything in one database transaction.

If any critical DB operation fails, roll back the transaction.

---

## Phase 7 — Invoice PDF

1. Create invoice HTML/template or PDF template.
2. Generate PDF after invoice creation.
3. Include:
   - Business details
   - Invoice number
   - Date
   - Customer details
   - Items
   - Quantity
   - Price
   - Tax
   - Discount
   - Total
   - Payment status
4. Store the generated PDF in a reliable location.
5. Return invoice metadata and PDF access information.

For production, prefer object storage rather than relying on ephemeral local filesystem storage.

---

## Phase 8 — WhatsApp Integration

Create a dedicated integration layer:

`app/integrations/whatsapp/`

The billing router should NOT directly contain Evolution Go API calls.

Flow:

Invoice created
    |
    v
PDF generated/stored
    |
    v
WhatsApp service
    |
    v
Evolution Go API
    |
    v
Customer WhatsApp

Implement:
- Send invoice
- Custom message
- Provider response handling
- Timeout/error handling
- WhatsApp log creation
- Retry mechanism

Critical rule:

**Invoice creation must succeed independently of WhatsApp delivery.**

If WhatsApp fails:
- Invoice remains valid
- Stock remains correctly updated
- Payment remains recorded
- WhatsApp log becomes `failed`
- User can retry later

---

## Phase 9 — Invoice APIs

Implement:
- POST `/invoices`
- GET `/invoices`
- GET `/invoices/{id}`
- GET `/invoices/{id}/pdf`
- POST `/invoices/{id}/send-whatsapp`
- GET `/invoices/{id}/whatsapp-logs`
- Optional resend endpoint

---

## Phase 10 — Dashboard & Reports

Implement summary endpoints:
- Today's sales
- Sales by date range
- Invoice count
- Pending amount
- Paid amount
- Low stock
- Top products

Keep reporting queries separate from transaction/business logic.

---

## Phase 11 — Frontend Integration

Frontend pages:

1. Login
2. Dashboard
3. POS / Create Bill
4. Products
5. Inventory
6. Customers
7. Invoices
8. Invoice Details
9. WhatsApp Logs
10. Reports
11. Settings

POS should prioritize speed:
- Search product
- Add item
- Change quantity
- Apply discount
- Select customer
- Choose payment method
- Generate invoice
- Send on WhatsApp

---

## Phase 12 — Testing

### Unit Tests
- Invoice calculations
- Discount
- Tax
- Payment status
- Stock calculations

### Integration Tests
- FastAPI + PostgreSQL
- Invoice transaction
- Inventory update
- PDF generation
- WhatsApp API integration

### Edge Cases
- Product does not exist
- Insufficient stock
- Duplicate SKU
- Duplicate invoice number
- Invalid customer phone
- WhatsApp API unavailable
- PDF generation failure
- Database transaction failure
- Concurrent invoice creation

---

## Phase 13 — Deployment

Backend:
- Deploy FastAPI on a suitable cloud platform.
- Configure production environment variables.
- Use Supabase PostgreSQL.
- Configure CORS for production frontend.
- Add logging.
- Add health checks.

Production secrets:
- DATABASE_URL
- JWT/Supabase Auth configuration
- Evolution Go API URL
- Evolution Go API key
- WhatsApp instance/configuration
- Storage configuration

Never commit `.env` or API keys to Git.

---

# 7. Recommended API Groups

`/auth/*`
`/products/*`
`/inventory/*`
`/customers/*`
`/invoices/*`
`/payments/*`
`/reports/*`
`/whatsapp/*`

Keep routers thin and move business logic into services.

---

# 8. Important Architectural Rules

1. **FastAPI is the business-logic layer.**
2. **Supabase PostgreSQL is the primary relational database.**
3. **Do not put business logic directly in frontend.**
4. **Do not put Evolution Go calls directly in billing routes.**
5. **Invoice + invoice items + stock changes should be transactional.**
6. **WhatsApp delivery must be decoupled from invoice creation.**
7. **Historical invoices must preserve item/price snapshots.**
8. **Every inventory change should be traceable through stock movements.**
9. **Use environment variables for all secrets.**
10. **Build MVP first; add advanced features only after the core billing flow is stable.**

---

# 9. MVP Definition

The first working version is complete when this flow works end-to-end:

**Login → Add Product → Add Customer → Create Bill → Save Invoice → Update Stock → Generate PDF → Send PDF on WhatsApp → Store WhatsApp Delivery Log**

Everything else can be layered on after this flow is reliable.
