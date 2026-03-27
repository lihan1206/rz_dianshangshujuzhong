from pydantic import BaseModel


class OverviewCard(BaseModel):
    title: str
    value: str
    sub_text: str


class TrendPoint(BaseModel):
    biz_date: str
    total_revenue: float
    total_orders: int


class PieSlice(BaseModel):
    name: str
    value: int


class TopProduct(BaseModel):
    name: str
    sales_amount: float


class DashboardBundle(BaseModel):
    overview: list[OverviewCard]
    trend: list[TrendPoint]
    status_pie: list[PieSlice]
    top_products: list[TopProduct]
    grow_text: str

