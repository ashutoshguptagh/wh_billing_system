from typing import Any, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import User


def create_user_in_db(db: Session, user_data: Any, supabase_user_id: str = "") -> User:
    """Create a user in the application database after Supabase signup or admin provisioning."""
    email = getattr(user_data, "email", None)
    name = getattr(user_data, "name", "")
    role = getattr(user_data, "role", "front")

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is required",
        )

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    user = User(
        email=email,
        name=name,
        role=role,
        supabase_user_id=supabase_user_id or None,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email).first()


def get_user_by_supabase_id(db: Session, supabase_user_id: str) -> Optional[User]:
    return db.query(User).filter(User.supabase_user_id == supabase_user_id).first()
