from datetime import date, datetime, timedelta
from decimal import Decimal

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import app_cfg
from app.core.security import hash_pwd

Base = declarative_base()
engine = create_engine(app_cfg.database_url, future=True, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)


def init_db():
    from app.models.import_model import ImportJobRow
    from app.models.order_model import OrderRow, SalesDailyRow
    from app.models.product_model import ProductRow
    from app.models.user_model import UserRole, UserRow
    from app.services.dashboard_svc import refresh_daily_stats

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        has_user = db.query(UserRow.id).first()
        if has_user:
            return

        admin = UserRow(
            username="admin",
            full_name="平台管理员",
            email="admin@ecom.local",
            role=UserRole.ADMIN,
            store_code="ALL",
            password_hash=hash_pwd("123456"),
        )
        analyst = UserRow(
            username="analyst",
            full_name="数据分析师",
            email="analyst@ecom.local",
            role=UserRole.ANALYST,
            store_code="ALL",
            password_hash=hash_pwd("123456"),
        )
        operator = UserRow(
            username="operator",
            full_name="华东运营",
            email="operator@ecom.local",
            role=UserRole.OPERATOR,
            store_code="SH-HUB",
            password_hash=hash_pwd("123456"),
        )
        db.add_all([admin, analyst, operator])
        db.flush()

        goods = [
            ProductRow(sku="SP-1001", name="轻羽防晒外套", category_name="服饰", store_code="SH-HUB", price=Decimal("159.00"), stock_qty=142, status="在售"),
            ProductRow(sku="SP-1002", name="山野速干裤", category_name="服饰", store_code="SH-HUB", price=Decimal("129.00"), stock_qty=98, status="在售"),
            ProductRow(sku="JM-2301", name="静音桌面加湿器", category_name="家居", store_code="HZ-LIFE", price=Decimal("89.00"), stock_qty=176, status="在售"),
            ProductRow(sku="SM-8801", name="磁吸车载支架", category_name="数码", store_code="SZ-DIGI", price=Decimal("69.00"), stock_qty=261, status="在售"),
            ProductRow(sku="SM-8802", name="蓝牙降噪耳机", category_name="数码", store_code="SZ-DIGI", price=Decimal("299.00"), stock_qty=84, status="热销"),
            ProductRow(sku="MY-3008", name="植萃修护面膜", category_name="美妆", store_code="SH-HUB", price=Decimal("119.00"), stock_qty=210, status="在售"),
        ]
        db.add_all(goods)
        db.flush()

        today = date.today()
        for idx, days_ago in enumerate(range(13, -1, -1), start=1):
            ordered_at = datetime.combine(today - timedelta(days=days_ago), datetime.min.time()).replace(hour=10 + idx % 7, minute=15)
            picked = goods[idx % len(goods)]
            qty = idx % 4 + 1
            order = OrderRow(
                order_no=f"ORD202603{idx:03d}",
                product_id=picked.id,
                product_name=picked.name,
                buyer_name=f"客户{idx}",
                store_code=picked.store_code,
                quantity=qty,
                pay_amount=picked.price * qty,
                order_status=["待发货", "已发货", "已完成", "退款中"][idx % 4],
                ordered_at=ordered_at,
            )
            db.add(order)

        db.add(
            ImportJobRow(
                data_type="商品数据",
                source_name="初始化内置数据",
                clean_notes="首批商品与订单已入库",
                row_count=20,
                ok_count=20,
                state="完成",
                created_by=admin.id,
            )
        )
        db.flush()
        refresh_daily_stats(db)
        db.commit()
    finally:
        db.close()

