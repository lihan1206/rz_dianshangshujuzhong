from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, ForeignKey, Integer, Numeric, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class OrderRow(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_no: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), nullable=False)
    product_name: Mapped[str] = mapped_column(String(120), nullable=False)
    buyer_name: Mapped[str] = mapped_column(String(80), nullable=False)
    store_code: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    pay_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    order_status: Mapped[str] = mapped_column(String(32), nullable=False)
    ordered_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())

    product = relationship("ProductRow")


class SalesDailyRow(Base):
    __tablename__ = "sales_daily"
    __table_args__ = (UniqueConstraint("biz_date", "store_code", name="uq_daily_store"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    biz_date: Mapped[date] = mapped_column(Date, nullable=False)
    store_code: Mapped[str] = mapped_column(String(40), nullable=False)
    total_orders: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_revenue: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)

