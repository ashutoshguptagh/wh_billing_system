import os
from pathlib import Path
from typing import Any, Dict, Optional
import requests

from app.core.config import settings


class WhatsAppClient:
    """Client for communicating with the local WhatsApp microservice."""

    def __init__(
        self,
        base_url: Optional[str] = None,
        api_key: Optional[str] = None,
        timeout: int = 30,
    ):
        self.base_url = (base_url or settings.openwa_base_url).rstrip("/")
        self.api_key = api_key or settings.openwa_api_key
        self.timeout = timeout

    @property
    def headers(self) -> Dict[str, str]:
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if self.api_key:
            headers["x-api-key"] = self.api_key
        return headers

    def get_status(self) -> Dict[str, Any]:
        """Check the status of the WhatsApp microservice and client session."""
        try:
            url = f"{self.base_url}/health"
            resp = requests.get(url, headers=self.headers, timeout=5)
            if resp.status_code == 200:
                data = resp.json()
                is_connected = bool(
                    data.get("ready")
                    or data.get("connected")
                    or data.get("clientStatus") in ["READY", "AUTHENTICATED"]
                    or data.get("status") in ["ok", "READY", "AUTHENTICATED"]
                )
                data["connected"] = is_connected
                data["ready"] = is_connected
                return data
            return {
                "ready": False,
                "connected": False,
                "status": f"HTTP {resp.status_code}",
                "error": resp.text,
            }
        except requests.RequestException as e:
            return {
                "ready": False,
                "connected": False,
                "status": "UNREACHABLE",
                "error": f"WhatsApp microservice is unreachable at {self.base_url}: {e}",
            }

    def get_qr(self) -> Dict[str, Any]:
        """Fetch QR status and base64 QR image from microservice."""
        try:
            url = f"{self.base_url}/api/qr"
            resp = requests.get(url, headers=self.headers, timeout=5)
            if resp.status_code == 200:
                return resp.json()
            return {"hasQr": False, "error": resp.text}
        except requests.RequestException as e:
            return {"hasQr": False, "error": str(e)}

    def reset_session(self) -> Dict[str, Any]:
        """Reset microservice session to force a fresh QR code generation."""
        try:
            url = f"{self.base_url}/api/reset-session"
            resp = requests.post(url, headers=self.headers, timeout=10)
            if resp.status_code == 200:
                return resp.json()
            return {"success": False, "error": resp.text}
        except requests.RequestException as e:
            return {"success": False, "error": str(e)}

    def send_text(self, phone: str, message: str) -> Dict[str, Any]:
        """Send a plain text message to a WhatsApp number."""
        clean_phone = self._clean_phone(phone)
        if not clean_phone:
            return {
                "success": False,
                "error": "Invalid or missing phone number.",
            }

        url = f"{self.base_url}/api/send-message"
        payload = {
            "phone": clean_phone,
            "message": message,
        }

        try:
            resp = requests.post(
                url, json=payload, headers=self.headers, timeout=self.timeout
            )
            data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
            if resp.status_code == 200 and data.get("success"):
                return {
                    "success": True,
                    "message_id": data.get("messageId"),
                    "timestamp": data.get("timestamp"),
                    "recipient": data.get("recipient"),
                }
            error_msg = data.get("error") or f"Service returned HTTP {resp.status_code}: {resp.text}"
            return {
                "success": False,
                "error": error_msg,
            }
        except requests.RequestException as e:
            return {
                "success": False,
                "error": f"Failed to connect to WhatsApp microservice: {e}",
            }

    def send_document(
        self,
        phone: str,
        file_path: str | Path,
        filename: Optional[str] = None,
        caption: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Send a PDF or document file to a WhatsApp number."""
        clean_phone = self._clean_phone(phone)
        if not clean_phone:
            return {
                "success": False,
                "error": "Invalid or missing phone number.",
            }

        path_obj = Path(file_path).resolve()
        if not path_obj.exists():
            return {
                "success": False,
                "error": f"File does not exist: {path_obj}",
            }

        url = f"{self.base_url}/api/send-document"
        payload = {
            "phone": clean_phone,
            "filePath": str(path_obj),
            "filename": filename or path_obj.name,
            "caption": caption or "",
        }

        try:
            resp = requests.post(
                url, json=payload, headers=self.headers, timeout=self.timeout
            )
            data = resp.json() if resp.headers.get("content-type", "").startswith("application/json") else {}
            if resp.status_code == 200 and data.get("success"):
                return {
                    "success": True,
                    "message_id": data.get("messageId"),
                    "timestamp": data.get("timestamp"),
                    "recipient": data.get("recipient"),
                    "filename": data.get("filename"),
                }
            error_msg = data.get("error") or f"Service returned HTTP {resp.status_code}: {resp.text}"
            return {
                "success": False,
                "error": error_msg,
            }
        except requests.RequestException as e:
            return {
                "success": False,
                "error": f"Failed to connect to WhatsApp microservice: {e}",
            }

    @staticmethod
    def _clean_phone(phone: str) -> Optional[str]:
        if not phone:
            return None
        cleaned = "".join(filter(str.isdigit, str(phone)))
        if len(cleaned) == 10:
            cleaned = "91" + cleaned
        return cleaned if len(cleaned) >= 10 else None


# Global singleton instance
whatsapp_client = WhatsAppClient()
