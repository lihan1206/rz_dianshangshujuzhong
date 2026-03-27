from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_db, get_login_user, get_product_editor_user
from app.schemas.product_schema import ProductForm, ProductItem, ProductOption, ProductPage
from app.services.product_svc import add_product, drop_product, fetch_product_options, fetch_products, save_product

router = APIRouter()


@router.get("", response_model=ProductPage)
def list_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    keyword: str | None = None,
    category_name: str | None = None,
    db: Session = Depends(get_db),
    me=Depends(get_login_user),
):
    items, total = fetch_products(db, me, page, page_size, keyword, category_name)
    return ProductPage(items=items, total=total)


@router.get("/options", response_model=list[ProductOption])
def list_product_options(db: Session = Depends(get_db), me=Depends(get_login_user)):
    return fetch_product_options(db, me)


@router.post("", response_model=ProductItem)
def create_product(body: ProductForm, db: Session = Depends(get_db), me=Depends(get_product_editor_user)):
    return add_product(db, me, body)


@router.put("/{prod_id}", response_model=ProductItem)
def update_product(prod_id: int, body: ProductForm, db: Session = Depends(get_db), me=Depends(get_product_editor_user)):
    row = save_product(db, prod_id, me, body)
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="商品不存在")
    return row


@router.delete("/{prod_id}")
def delete_product(prod_id: int, db: Session = Depends(get_db), me=Depends(get_product_editor_user)):
    ok, msg = drop_product(db, prod_id, me)
    if not ok:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
    return {"message": msg}
