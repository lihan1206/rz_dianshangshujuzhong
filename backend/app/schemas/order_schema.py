from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class OrderForm(BaseModel):
    order_no: str = Field(min_length=4, max_length=40)
    product_id: int = Field(ge=1)
    buyer_name: str = Field(min_length=2, max_length=80)
    quantity: int = Field(ge=1)
    pay_amount: Decimal = Field(gt=0)
    order_status: str = Field(min_length=2, max_length=32)
    ordered_at: datetime


class OrderItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    order_no: str
    product_id: int
    product_name: str
    buyer_name: str
    store_code: str
    quantity: int
    pay_amount: float
    order_status: str
    ordered_at: datetime


class OrderPage(BaseModel):
    items: list[OrderItem]
    total: int
