
import httpx

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.user import User
from app.schemas.auth import UserRegister, UserResponse,UserCreate
from app.services.auth_service import create_user_in_db, get_user_by_email


router = APIRouter(prefix="/auth", tags=["Authentication"])


class UserUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    role: str | None = None
    is_active: bool | None = None


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    """Create Supabase Auth user and local database profile."""

    # Check existing email
    if get_user_by_email(db, user_data.email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered.",
        )

    # Validate role
    if user_data.role not in ("admin", "front"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid role.",
        )

    # Supabase configuration
    supabase_url = settings.supabase_url.strip().rstrip("/")
    service_key = settings.supabase_service_role_key.strip()

    if not supabase_url or not service_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Supabase configuration is missing.",
        )

    endpoint = f"{supabase_url}/auth/v1/admin/users"

    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
    }

    payload = {
        "email": user_data.email,
        "password": user_data.password,
        "email_confirm": True,
        "user_metadata": {
            "name": user_data.name,
            "role": user_data.role,
        },
    }

    # Create user in Supabase Auth
    try:
        response = httpx.post(
            endpoint,
            headers=headers,
            json=payload,
            timeout=20.0,
        )
    except httpx.RequestError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to connect to Supabase.",
        )

    if response.status_code in (400, 422):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Supabase rejected user creation. Check the email and password.",
        )

    if response.is_error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Supabase user creation failed.",
        )

    # Get Supabase UUID
    try:
        supabase_user_id = response.json()["id"]
    except (ValueError, KeyError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Invalid response from Supabase.",
        )

    # Create local PostgreSQL profile
    try:
        user = create_user_in_db(
            db=db,
            user_data=user_data,
            supabase_user_id=supabase_user_id,
        )

        return user

    except Exception as exc:
        db.rollback()

        # Roll back Supabase account if local profile creation fails
        try:
            httpx.delete(
                f"{endpoint}/{supabase_user_id}",
                headers=headers,
                timeout=15.0,
            )
        except httpx.RequestError:
            pass

        if isinstance(exc, SQLAlchemyError):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Unable to save user in database.",
            )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="User profile creation failed.",
        )


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
):
    """Return current authenticated user."""
    return current_user


@router.get("/users", response_model=list[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    """List all users. Admin only."""
    return db.query(User).order_by(User.id.desc()).all()


@router.patch("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    user_data: UserUpdate,
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_admin),
):
    """Update user profile, role or active status."""

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )

    updates = user_data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update fields provided.",
        )

    if "role" in updates and updates["role"] not in ("admin", "front"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Role must be admin or front.",
        )

    if user.id == admin_user.id and updates.get("is_active") is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own account.",
        )

    if user.id == admin_user.id and updates.get("role") == "front":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot remove your own admin role.",
        )

    try:
        for field, value in updates.items():
            setattr(user, field, value)

        db.commit()
        db.refresh(user)

        return user

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update user.",
        )
