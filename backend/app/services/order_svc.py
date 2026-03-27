from app.models.order_model import OrderRow
from app.models.product_model import ProductRow
from app.models.user_model import UserRole
from app.services.dashboard_svc import refresh_daily_stats


def query_orders(db, me, page: int, page_size: int, status_text: str | None, keyword: str | None):
    query = db.query(OrderRow)
    if me.role == UserRole.OPERATOR and me.store_code:
        query = query.filter(OrderRow.store_code == me.store_code)
    if status_text:
        query = query.filter(OrderRow.order_status == status_text)
    if keyword:
        like_kw = f"%{keyword.strip()}%"
        query = query.filter(
            (OrderRow.order_no.ilike(like_kw))
            | (OrderRow.product_name.ilike(like_kw))
            | (OrderRow.buyer_name.ilike(like_kw))
        )
    total = query.count()
    items = (
        query.order_by(OrderRow.ordered_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return items, total


def _find_scoped_product(db, me, product_id: int):
    query = db.query(ProductRow).filter(ProductRow.id == product_id)
    if me.role == UserRole.OPERATOR and me.store_code:
        query = query.filter(ProductRow.store_code == me.store_code)
    return query.first()


def _find_scoped_order(db, me, order_id: int):
    query = db.query(OrderRow).filter(OrderRow.id == order_id)
    if me.role == UserRole.OPERATOR and me.store_code:
        query = query.filter(OrderRow.store_code == me.store_code)
    return query.first()


def _has_dup_order_no(db, order_no: str, exclude_id: int | None = None):
    query = db.query(OrderRow.id).filter(OrderRow.order_no == order_no)
    if exclude_id is not None:
        query = query.filter(OrderRow.id != exclude_id)
    return query.first() is not None


def add_order(db, me, body):
    if _has_dup_order_no(db, body.order_no):
        return None, "订单号已存在"

    product = _find_scoped_product(db, me, body.product_id)
    if not product:
        return None, "商品不存在或当前账号无权使用该商品"

    row = OrderRow(
        order_no=body.order_no,
        product_id=product.id,
        product_name=product.name,
        buyer_name=body.buyer_name,
        store_code=product.store_code,
        quantity=body.quantity,
        pay_amount=body.pay_amount,
        order_status=body.order_status,
        ordered_at=body.ordered_at,
    )
    db.add(row)
    db.flush()
    refresh_daily_stats(db)
    db.commit()
    db.refresh(row)
    return row, "订单已创建"


def save_order(db, order_id: int, me, body):
    row = _find_scoped_order(db, me, order_id)
    if not row:
        return None, "订单不存在"

    if _has_dup_order_no(db, body.order_no, exclude_id=order_id):
        return None, "订单号已存在"

    product = _find_scoped_product(db, me, body.product_id)
    if not product:
        return None, "商品不存在或当前账号无权使用该商品"

    row.order_no = body.order_no
    row.product_id = product.id
    row.product_name = product.name
    row.buyer_name = body.buyer_name
    row.store_code = product.store_code
    row.quantity = body.quantity
    row.pay_amount = body.pay_amount
    row.order_status = body.order_status
    row.ordered_at = body.ordered_at
    db.flush()
    refresh_daily_stats(db)
    db.commit()
    db.refresh(row)
    return row, "订单已更新"


def drop_order(db, order_id: int, me):
    row = _find_scoped_order(db, me, order_id)
    if not row:
        return False, "订单不存在"

    db.delete(row)
    db.flush()
    refresh_daily_stats(db)
    db.commit()
    return True, "订单已删除"
