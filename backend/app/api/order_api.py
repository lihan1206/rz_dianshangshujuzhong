from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_login_user, get_order_editor_user
from app.schemas.order_schema import OrderForm, OrderItem, OrderPage
from app.services.order_svc import add_order, drop_order, query_orders, save_order

router = APIRouter()


@router.get("", response_model=OrderPage)
def list_orders(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    status_text: str | None = None,
    keyword: str | None = None,
    db: Session = Depends(get_db),
    me=Depends(get_login_user),
):
    items, total = query_orders(db, me, page, page_size, status_text, keyword)
    return OrderPage(items=items, total=total)


@router.post("", response_model=OrderItem)
def create_order(body: OrderForm, db: Session = Depends(get_db), me=Depends(get_order_editor_user)):
    row, msg = add_order(db, me, body)
    if not row:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
    return row


@router.put("/{order_id}", response_model=OrderItem)
def update_order(order_id: int, body: OrderForm, db: Session = Depends(get_db), me=Depends(get_order_editor_user)):
    row, msg = save_order(db, order_id, me, body)
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND if msg == "订单不存在" else status.HTTP_400_BAD_REQUEST,
            detail=msg,
        )
    return row


@router.delete("/{order_id}")
def delete_order(order_id: int, db: Session = Depends(get_db), me=Depends(get_order_editor_user)):
    ok, msg = drop_order(db, order_id, me)
    if not ok:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=msg)
    return {"message": msg}
