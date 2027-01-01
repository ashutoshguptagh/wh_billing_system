from pydantic import BaseModel, Field


class CustomerCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    phone: str = Field(min_length=7, max_length=20)

    whatsapp_number: str | None = Field(
        default=None,
        min_length=7,
        max_length=20,
    )

    email: str | None = Field(
        default=None,
        max_length=255,
    )

    address: str | None = None
    dob: str | None = Field(default=None, max_length=20)


class CustomerUpdate(BaseModel):
    name: str | None = Field(
        default=None,
        min_length=1,
        max_length=150,
    )

    phone: str | None = Field(
        default=None,
        min_length=7,
        max_length=20,
    )

    whatsapp_number: str | None = Field(
        default=None,
        min_length=7,
        max_length=20,
    )

    email: str | None = Field(
        default=None,
        max_length=255,
    )

    address: str | None = None
    dob: str | None = Field(default=None, max_length=20)


class CustomerResponse(BaseModel):
    id: int
    name: str
    phone: str
    whatsapp_number: str | None
    email: str | None
    address: str | None
    dob: str | None = None

    model_config = {
        "from_attributes": True
    }