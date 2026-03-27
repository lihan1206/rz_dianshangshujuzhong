from collections import defaultdict
from decimal import Decimal

from sqlalchemy import desc, func

from app.models.order_model import OrderRow, SalesDailyRow
from app.models.product_model import ProductRow
from app.models.user_model import UserRole, UserRow


def _apply_scope(query, me):
    if me.role == UserRole.OPERATOR and me.store_code:
        return query.filter(OrderRow.store_code == me.store_code)
    return query


def refresh_daily_stats(db):
    db.query(SalesDailyRow).delete()
    stat_map = defaultdict(lambda: {"orders": 0, "money": Decimal("0")})
    rows = db.query(OrderRow).all()
    for row in rows:
        key = (row.ordered_at.date(), row.store_code)
        stat_map[key]["orders"] += 1
        stat_map[key]["money"] += row.pay_amount

    for (biz_date, store_code), payload in stat_map.items():
        db.add(
            SalesDailyRow(
                biz_date=biz_date,
                store_code=store_code,
                total_orders=payload["orders"],
                total_revenue=payload["money"],
            )
        )
    db.flush()


def build_dashboard_bundle(me):
    from app.db.base import SessionLocal

    db = SessionLocal()
    try:
        q = _apply_scope(db.query(OrderRow), me)
        order_rows = q.order_by(OrderRow.ordered_at.asc()).all()

        total_revenue = sum(float(x.pay_amount) for x in order_rows)
        total_orders = len(order_rows)
        total_customers = len({x.buyer_name for x in order_rows})
        todo_cnt = len([x for x in order_rows if x.order_status == "待发货"])

        stat_query = db.query(SalesDailyRow)
        if me.role == UserRole.OPERATOR and me.store_code:
            stat_query = stat_query.filter(SalesDailyRow.store_code == me.store_code)
        trend_rows = stat_query.order_by(SalesDailyRow.biz_date.asc()).all()

        pie_map = defaultdict(int)
        for row in order_rows:
            pie_map[row.order_status] += 1

        top_query = (
            _apply_scope(
                db.query(OrderRow.product_name, func.sum(OrderRow.pay_amount).label("amt")),
                me,
            )
            .group_by(OrderRow.product_name)
            .order_by(desc("amt"))
            .limit(5)
            .all()
        )

        active_products = db.query(ProductRow.id)
        if me.role == UserRole.OPERATOR and me.store_code:
            active_products = active_products.filter(ProductRow.store_code == me.store_code)
        prod_count = active_products.count()

        staff_count = db.query(UserRow.id).count()
        if me.role == UserRole.OPERATOR:
            grow_text = f"当前仅查看门店 {me.store_code} 数据，累计覆盖 {prod_count} 个商品。"
        else:
            grow_text = f"当前中台已覆盖 {prod_count} 个商品、{staff_count} 个业务账号。"

        return {
            "overview": [
                {"title": "累计销售额", "value": f"¥{total_revenue:,.0f}", "sub_text": "真实订单汇总"},
                {"title": "订单总量", "value": str(total_orders), "sub_text": f"待处理 {todo_cnt} 单"},
                {"title": "活跃客户数", "value": str(total_customers), "sub_text": "按订单去重"},
                {"title": "在库商品数", "value": str(prod_count), "sub_text": "可参与分析"},
            ],
            "trend": [
                {
                    "biz_date": row.biz_date.strftime("%m-%d"),
                    "total_revenue": float(row.total_revenue),
                    "total_orders": row.total_orders,
                }
                for row in trend_rows
            ],
            "status_pie": [{"name": k, "value": v} for k, v in pie_map.items()],
            "top_products": [{"name": item[0], "sales_amount": float(item[1])} for item in top_query],
            "grow_text": grow_text,
        }
    finally:
        db.close()

