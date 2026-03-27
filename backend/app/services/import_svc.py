from io import BytesIO

import pandas as pd
from fastapi import UploadFile

from app.core.security import hash_pwd
from app.models.import_model import ImportJobRow
from app.models.order_model import OrderRow
from app.models.product_model import ProductRow
from app.models.user_model import UserRole, UserRow
from app.services.dashboard_svc import refresh_daily_stats


def _read_sheet(file_name: str, raw_bytes: bytes):
    lower_name = file_name.lower()
    if lower_name.endswith(".csv"):
        return pd.read_csv(BytesIO(raw_bytes))
    if lower_name.endswith(".xlsx") or lower_name.endswith(".xls"):
        return pd.read_excel(BytesIO(raw_bytes))
    raise ValueError("仅支持上传 CSV 或 Excel 文件")


def _clean_text(val, default=""):
    if pd.isna(val):
        return default
    return str(val).strip()


async def handle_upload(db, me, data_type: str, file: UploadFile):
    raw = await file.read()
    if not raw:
        raise ValueError("上传文件为空")

    df = _read_sheet(file.filename or "未命名文件", raw)
    df.columns = [str(col).strip().lower() for col in df.columns]
    df = df.drop_duplicates()

    ok_count = 0
    note = "已完成清洗、去重与入库"

    if data_type == "products":
        for _, row in df.iterrows():
            sku = _clean_text(row.get("sku"))
            name = _clean_text(row.get("name"))
            if not sku or not name:
                continue
            saved = db.query(ProductRow).filter(ProductRow.sku == sku).first()
            if not saved:
                saved = ProductRow(sku=sku, name=name, category_name="未分类", store_code="SH-HUB", price=0, stock_qty=0, status="待上架")
                db.add(saved)
            saved.name = name
            saved.category_name = _clean_text(row.get("category_name"), "未分类")
            saved.store_code = _clean_text(row.get("store_code"), "SH-HUB")
            saved.price = float(row.get("price") or 0)
            saved.stock_qty = int(row.get("stock_qty") or 0)
            saved.status = _clean_text(row.get("status"), "在售")
            ok_count += 1
    elif data_type == "orders":
        for _, row in df.iterrows():
            order_no = _clean_text(row.get("order_no"))
            sku = _clean_text(row.get("sku"))
            if not order_no or not sku:
                continue
            prod = db.query(ProductRow).filter(ProductRow.sku == sku).first()
            if not prod:
                continue
            saved = db.query(OrderRow).filter(OrderRow.order_no == order_no).first()
            if saved:
                continue
            qty = int(row.get("quantity") or 1)
            db.add(
                OrderRow(
                    order_no=order_no,
                    product_id=prod.id,
                    product_name=prod.name,
                    buyer_name=_clean_text(row.get("buyer_name"), "匿名客户"),
                    store_code=_clean_text(row.get("store_code"), prod.store_code),
                    quantity=qty,
                    pay_amount=float(row.get("pay_amount") or float(prod.price) * qty),
                    order_status=_clean_text(row.get("order_status"), "待发货"),
                    ordered_at=pd.to_datetime(row.get("ordered_at"), errors="coerce").to_pydatetime() if row.get("ordered_at") is not None else pd.Timestamp.now().to_pydatetime(),
                )
            )
            ok_count += 1
        refresh_daily_stats(db)
    elif data_type == "users":
        for _, row in df.iterrows():
            username = _clean_text(row.get("username"))
            if not username:
                continue
            saved = db.query(UserRow).filter(UserRow.username == username).first()
            if saved:
                continue
            role_text = _clean_text(row.get("role"), "operator").lower()
            role = UserRole.ADMIN if role_text == "admin" else UserRole.ANALYST if role_text == "analyst" else UserRole.OPERATOR
            db.add(
                UserRow(
                    username=username,
                    full_name=_clean_text(row.get("full_name"), username),
                    email=_clean_text(row.get("email"), f"{username}@ecom.local"),
                    role=role,
                    store_code=_clean_text(row.get("store_code"), "SH-HUB"),
                    password_hash=hash_pwd("123456"),
                )
            )
            ok_count += 1
        note = "已过滤重复账号，新账号默认密码为 123456"
    else:
        raise ValueError("数据类型不支持")

    job = ImportJobRow(
        data_type={"products": "商品数据", "orders": "订单数据", "users": "账号数据"}[data_type],
        source_name=file.filename or "未命名文件",
        clean_notes=note,
        row_count=len(df.index),
        ok_count=ok_count,
        state="完成",
        created_by=me.id,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


def list_import_jobs(db, me):
    query = db.query(ImportJobRow).order_by(ImportJobRow.created_at.desc())
    if me.role != UserRole.ADMIN:
        query = query.filter(ImportJobRow.created_by == me.id)
    return query.all()
