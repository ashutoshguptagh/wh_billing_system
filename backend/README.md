# WH Billing System + WhatsApp Integration

Shop / Business Billing System built with **FastAPI**, **Supabase PostgreSQL**, **ReportLab PDF generation**, and a **WhatsApp Microservice**.

---

## 1. How to Start the Services

### A. WhatsApp Microservice (Port 8080)
From the root directory or `whatsapp-service/`:
```powershell
cd whatsapp-service
npm start
```
- **Service URL**: `http://127.0.0.1:8080`
- **Health Check**: `http://127.0.0.1:8080/health`
- **QR Code View**: `http://127.0.0.1:8080/qr` (Scan using WhatsApp -> Linked Devices)
- Sessions are saved locally in `whatsapp-service/.wwebjs_auth/` so re-scanning is not required on restart unless logged out.

### B. FastAPI Backend (Port 8000)
From the `backend/` directory:
```powershell
cd backend
.\venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```
- **Interactive Swagger Docs**: `http://127.0.0.1:8000/docs`
- **Backend Health**: `http://127.0.0.1:8000/health`
- **WhatsApp Status**: `http://127.0.0.1:8000/whatsapp/status`

---

## 2. WhatsApp API Endpoints

### Send Invoice PDF to Customer
```http
POST /invoices/{invoice_id}/send-whatsapp
Content-Type: application/json

{
  "phone": "918879392917",           // Optional: overrides customer's phone
  "caption": "Your invoice details",  // Optional: custom message caption
  "force_resend": false               // Optional: bypass duplicate send check
}
```

### Send Test Text Message
```http
POST /whatsapp/test-text
Content-Type: application/json

{
  "phone": "918879392917",
  "message": "Hello from Billing System!"
}
```

### Check WhatsApp Connection
```http
GET /whatsapp/status
```

---

## 3. Environment Configuration
Stored in `backend/.env` (excluded from Git):
- `DATABASE_URL`: Supabase PostgreSQL connection string
- `OPENWA_BASE_URL`: `http://127.0.0.1:8080`
- `OPENWA_API_KEY`: Secret API key for microservice authentication