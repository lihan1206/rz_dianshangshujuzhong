from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class ProductForm(BaseModel):
    sku: str = Field(min_length=3, max_length=40)
    name: str = Field(min_length=2, max_length=120)
    category_name: str = Field(min_length=2, max_length=60)
    store_code: str = Field(min_length=2, max_length=40)
    price: Decimal = Field(gt=0)
    stock_qty: int = Field(ge=0)
    status: str = Field(min_length=2, max_length=32)


class ProductItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sku: str
    name: str
    category_name: str
    store_code: str
    price: float
    stock_qty: int
    status: str
    created_at: datetime
    updated_at: datetime


class ProductOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sku: str
    name: str
    store_code: str
    price: float
    status: str


class ProductPage(BaseModel):
    items: list[ProductItem]
    total: int
