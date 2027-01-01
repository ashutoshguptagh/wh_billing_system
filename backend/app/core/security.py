
from typing import Any, Dict

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.exc import ProgrammingError
from jwt import PyJWKClient

from app.core.config import settings
from app.core.database import get_db
from app.models.user import User

security = HTTPBearer(auto_error=True)


def verify_supabase_token(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> Dict[str, Any]:
    """Verify Supabase JWT using HS256 secret or Supabase JWKS."""

    token = credentials.credentials

    try:
        header = jwt.get_unverified_header(token)
        algorithm = header.get("alg")

        if algorithm == "HS256":
            jwt_secret = settings.supabase_jwt_secret.strip()

            if not jwt_secret or jwt_secret.startswith("YOUR_"):
                raise HTTPException(
                    status_code=500,
                    detail="SUPABASE_JWT_SECRET is not configured",
                )

            key = jwt_secret

        elif algorithm in ("ES256", "RS256"):
            supabase_url = settings.supabase_url.strip().rstrip("/")

            if not supabase_url:
                raise HTTPException(
                    status_code=500,
                    detail="SUPABASE_URL is not configured",
                )

            jwks_url = (
                f"{supabase_url}/auth/v1/.well-known/jwks.json"
            )

            jwks_client = PyJWKClient(jwks_url)
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            key = signing_key.key

        else:
            raise HTTPException(
                status_code=401,
                detail=f"Unsupported JWT algorithm: {algorithm}",
            )

        payload = jwt.decode(
            token,
            key,
            algorithms=[algorithm],
            options={"verify_aud": False},
        )

        return payload

    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=401,
            detail="Token has expired",
        )

    except jwt.InvalidTokenError as err:
        raise HTTPException(
            status_code=401,
            detail=f"Invalid token: {str(err)}",
        )

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Unable to verify Supabase token",
        )

def get_current_user(
    db=Depends(get_db),
    token_payload: Dict[str, Any] = Depends(verify_supabase_token),
) -> User:
    """
    Get the current authenticated user from the DB.
    Synchronizes Supabase Auth users into the application database if not already linked.
    """
    supabase_user_id = token_payload.get("sub")
    if not supabase_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload: missing sub claim",
        )

    email = token_payload.get("email")

    try:
        # 1. Lookup by Supabase user id
        user = db.query(User).filter(User.supabase_user_id == supabase_user_id).first()

        # 2. If not found by supabase_user_id, lookup by email and link
        if not user and email:
            user = db.query(User).filter(User.email == email).first()
            if user:
                user.supabase_user_id = supabase_user_id
                db.commit()
                db.refresh(user)

        # 3. If user doesn't exist in local database yet, auto-sync from Supabase payload
        if not user and email:
            user_meta = token_payload.get("user_metadata") or {}
            name = user_meta.get("name") or email.split("@")[0]
            # First user in the system automatically gets admin role
            is_first_user = db.query(User).count() == 0
            role = "admin" if is_first_user else str(user_meta.get("role") or "front")

            user = User(
                email=email,
                name=name,
                role=role if role in ("admin", "front") else "front",
                supabase_user_id=supabase_user_id,
                is_active=True,
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found in application database",
            )

        # 4. Check active status
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is deactivated",
            )

        return user

    except ProgrammingError as exc:
        db.rollback()
        if "users" in str(exc).lower():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database table 'users' does not exist. Please run alembic migrations.",
            )
        raise


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that requires admin role."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user


def require_front_or_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency that allows both front and admin roles."""
    return current_user
