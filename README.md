# 电商数据中台可视化分析系统

## 🛠 技术栈
- Frontend: React 18 + TypeScript + Ant Design + ECharts + Vite
- Backend: FastAPI + SQLAlchemy + JWT + Pandas
- Database: PostgreSQL 15

## 🚀 启动指南 (How to Run)
1. 确保 Docker Desktop 已启动。
2. 在根目录执行：`docker compose up --build`
3. 等待前后端与数据库容器全部启动完成。
4. 如果 `3000` 端口已被占用，可改用：`FRONTEND_PORT=3001 docker compose up --build`

## 🔗 服务地址 (Services)
- Frontend: http://localhost:3000
- Frontend（自定义端口时）: `http://localhost:${FRONTEND_PORT}`
- Backend Swagger: http://localhost:8000/docs
- Database: localhost:5432 (user: postgres / pass: postgres / db: ecom_hub)

## 🧪 测试账号
- Admin: admin / 123456
- Analyst: analyst / 123456
- Operator: operator / 123456

## 项目说明
- 首页提供经营看板，展示销售额、订单趋势、状态分布与商品排行。
- 商品台账支持真实数据库增删改查，删除动作采用界面弹窗确认。
- 数据接入页支持上传 CSV 或 Excel 文件，并执行去重、清洗与真实入库。
- 订单流转页支持按状态与关键字筛选，运营账号仅能查看所属门店数据。
