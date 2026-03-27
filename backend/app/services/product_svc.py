from app.models.order_model import OrderRow
from app.models.product_model import ProductRow
from app.models.user_model import UserRole


def fetch_products(db, me, page: int, page_size: int, keyword: str | None, category_name: str | None):
    query = db.query(ProductRow)
    if me.role == UserRole.OPERATOR and me.store_code:
        query = query.filter(ProductRow.store_code == me.store_code)
    if keyword:
        like_kw = f"%{keyword.strip()}%"
        query = query.filter((ProductRow.name.ilike(like_kw)) | (ProductRow.sku.ilike(like_kw)))
    if category_name:
        query = query.filter(ProductRow.category_name == category_name)

    total = query.count()
    items = (
        query.order_by(ProductRow.updated_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return items, total


def fetch_product_options(db, me):
    query = db.query(ProductRow)
    if me.role == UserRole.OPERATOR and me.store_code:
        query = query.filter(ProductRow.store_code == me.store_code)
    return query.order_by(ProductRow.name.asc()).all()


def add_product(db, me, body):
    row = ProductRow(**body.model_dump())
    if me.role == UserRole.OPERATOR and me.store_code:
        row.store_code = me.store_code
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def save_product(db, prod_id: int, me, body):
    row = db.query(ProductRow).filter(ProductRow.id == prod_id).first()
    if not row:
        return None
    if me.role == UserRole.OPERATOR and row.store_code != me.store_code:
        return None
    for key, val in body.model_dump().items():
        setattr(row, key, val)
    db.commit()
    db.refresh(row)
    return row


def drop_product(db, prod_id: int, me):
    row = db.query(ProductRow).filter(ProductRow.id == prod_id).first()
    if not row:
        return False, "商品不存在"
    if me.role == UserRole.OPERATOR and row.store_code != me.store_code:
        return False, "当前账号无法删除该商品"
    has_order = db.query(OrderRow.id).filter(OrderRow.product_id == prod_id).first()
    if has_order:
        return False, "该商品已产生订单，暂时不能删除"
    db.delete(row)
    db.commit()
    return True, "商品已删除"
