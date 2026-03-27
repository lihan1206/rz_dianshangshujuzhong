from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth_api, dashboard_api, import_api, order_api, product_api
from app.core.config import app_cfg
from app.core.logkit import setup_logging
from app.db.base import init_db


setup_logging()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title=app_cfg.app_name, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_api.router, prefix="/api/auth", tags=["认证"])
app.include_router(dashboard_api.router, prefix="/api/dashboard", tags=["仪表盘"])
app.include_router(product_api.router, prefix="/api/products", tags=["商品"])
app.include_router(order_api.router, prefix="/api/orders", tags=["订单"])
app.include_router(import_api.router, prefix="/api/imports", tags=["数据接入"])


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": app_cfg.app_name}

