import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Form, Input, InputNumber, Modal, Select, Space, Table, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import type { ColumnsType } from 'antd/es/table';
import { ZodError, z } from 'zod';

import http, { takeErrMsg } from '../api/http';
import { useAuth } from '../store/auth';

type OrderRow = {
  id: number;
  order_no: string;
  product_id: number;
  product_name: string;
  buyer_name: string;
  store_code: string;
  quantity: number;
  pay_amount: number;
  order_status: string;
  ordered_at: string;
};

type ProductOption = {
  id: number;
  sku: string;
  name: string;
  store_code: string;
  price: number;
  status: string;
};

const orderSchema = z.object({
  order_no: z.string().min(4, '请填写订单号'),
  product_id: z.number().int().positive('请选择商品'),
  buyer_name: z.string().min(2, '请填写客户名称'),
  quantity: z.number().int().min(1, '数量至少为 1'),
  pay_amount: z.number().positive('支付金额必须大于 0'),
  order_status: z.string().min(2, '请选择订单状态'),
  ordered_at: z.string().min(1, '请选择下单时间'),
});

const orderStatusOptions = [
  { label: '待发货', value: '待发货' },
  { label: '已发货', value: '已发货' },
  { label: '已完成', value: '已完成' },
  { label: '退款中', value: '退款中' },
];

function formatDateTimeInput(value: string) {
  const date = new Date(value);
  const pad = (num: number) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function normalizeDateTimeValue(value: string) {
  return value.length === 16 ? `${value}:00` : value;
}

export function OrdersPage() {
  const { modal, message } = App.useApp();
  const { user } = useAuth();
  const [rows, setRows] = useState<OrderRow[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusText, setStatusText] = useState<string | undefined>();
  const [keyword, setKeyword] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<OrderRow | null>(null);
  const [form] = Form.useForm();

  const canEdit = user?.role === 'admin' || user?.role === 'operator';
  const permissionText =
    user?.role === 'admin'
      ? '当前账号为管理员，可新增、编辑、删除全部订单。'
      : user?.role === 'operator'
        ? `当前账号为运营岗，可维护本门店订单（${user.store_code || '未分配门店'}）。`
        : '当前账号为分析师，仅可查看订单流转；如需增删改查，请切换管理员或运营岗账号。';

  const selectedProductId = Form.useWatch('product_id', form);
  const selectedProduct = products.find((item) => item.id === selectedProductId);

  const loadRows = async (nextPage = page, nextStatus = statusText, nextKeyword = keyword) => {
    setLoading(true);
    try {
      const { data } = await http.get('/orders', {
        params: {
          page: nextPage,
          page_size: 10,
          status_text: nextStatus,
          keyword: nextKeyword || undefined,
        },
      });
      setRows(data.items);
      setTotal(data.total);
      setPage(nextPage);
    } catch (error) {
      message.error(takeErrMsg(error));
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    setLoadingProducts(true);
    try {
      const { data } = await http.get<ProductOption[]>('/products/options');
      setProducts(data);
    } catch (error) {
      message.error(takeErrMsg(error));
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    void loadRows(1, statusText, keyword);
  }, [statusText]);

  useEffect(() => {
    void loadProducts();
  }, []);

  const syncPayAmount = (nextProductId?: number, nextQuantity?: number | null) => {
    const product = products.find((item) => item.id === (nextProductId ?? form.getFieldValue('product_id')));
    const quantity = nextQuantity ?? form.getFieldValue('quantity');
    if (!product || !quantity) {
      return;
    }
    form.setFieldValue('pay_amount', Number((product.price * quantity).toFixed(2)));
  };

  const openNew = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      quantity: 1,
      order_status: '待发货',
      ordered_at: formatDateTimeInput(new Date().toISOString()),
    });
    setEditorOpen(true);
  };

  const openEdit = (row: OrderRow) => {
    setEditing(row);
    form.setFieldsValue({
      ...row,
      ordered_at: formatDateTimeInput(row.ordered_at),
    });
    setEditorOpen(true);
  };

  const submitForm = async () => {
    try {
      const raw = await form.validateFields();
      const body = orderSchema.parse({
        ...raw,
        ordered_at: normalizeDateTimeValue(raw.ordered_at),
      });
      setSaving(true);
      if (editing) {
        await http.put(`/orders/${editing.id}`, body);
        message.success('订单已更新');
      } else {
        await http.post('/orders', body);
        message.success('订单已创建');
      }
      setEditorOpen(false);
      await loadRows(1, statusText, keyword);
    } catch (error) {
      if (error instanceof ZodError) {
        message.error(error.issues[0]?.message || '输入内容不合法');
      } else if ((error as { errorFields?: unknown[] })?.errorFields) {
        return;
      } else {
        message.error(takeErrMsg(error));
      }
    } finally {
      setSaving(false);
    }
  };

  const askDelete = (row: OrderRow) => {
    modal.confirm({
      title: '确认删除该订单吗',
      content: `删除后将无法恢复：${row.order_no}`,
      okText: '确认删除',
      cancelText: '暂不删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await http.delete(`/orders/${row.id}`);
          message.success('订单已删除');
          await loadRows(1, statusText, keyword);
        } catch (error) {
          message.error(takeErrMsg(error));
        }
      },
    });
  };

  const columns: ColumnsType<OrderRow> = [
    { title: '订单号', dataIndex: 'order_no' },
    { title: '商品名称', dataIndex: 'product_name' },
    { title: '客户名称', dataIndex: 'buyer_name' },
    { title: '门店编码', dataIndex: 'store_code' },
    { title: '数量', dataIndex: 'quantity' },
    {
      title: '支付金额',
      dataIndex: 'pay_amount',
      render: (val: number) => `¥${val.toFixed(2)}`,
    },
    {
      title: '状态',
      dataIndex: 'order_status',
      render: (val: string) => (
        <Tag color={val === '已完成' ? 'green' : val === '待发货' ? 'gold' : val === '退款中' ? 'red' : 'blue'}>{val}</Tag>
      ),
    },
    {
      title: '下单时间',
      dataIndex: 'ordered_at',
      render: (val: string) => new Date(val).toLocaleString('zh-CN'),
    },
  ];

  if (canEdit) {
    columns.push({
      title: '操作',
      key: 'action',
      render: (_: unknown, row: OrderRow) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => openEdit(row)}>
            编辑
          </Button>
          <Button danger icon={<DeleteOutlined />} onClick={() => askDelete(row)}>
            删除
          </Button>
        </Space>
      ),
    });
  }

  return (
    <div className="page-stack">
      <div className="hero-strip">
        <div>
          <Typography.Title level={2}>订单流转</Typography.Title>
          <Typography.Paragraph>支持按状态与关键字快速筛查真实订单，并直接维护订单数据。</Typography.Paragraph>
        </div>
      </div>
      <Card className="glass-card">
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Alert
            type={canEdit ? 'info' : 'warning'}
            showIcon
            message="订单流转权限说明"
            description={permissionText}
          />
          <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
            <Space wrap>
              <Input.Search
                placeholder="搜索订单号、商品或客户"
                allowClear
                enterButton="查询"
                onSearch={(val) => {
                  setKeyword(val);
                  void loadRows(1, statusText, val);
                }}
                style={{ width: 320 }}
              />
              <Select
                allowClear
                placeholder="订单状态"
                style={{ width: 180 }}
                value={statusText}
                onChange={setStatusText}
                options={orderStatusOptions}
              />
            </Space>
            <Space wrap>
              <Button onClick={() => void loadRows(1, statusText, keyword)}>刷新数据</Button>
              {canEdit ? (
                <Button type="primary" icon={<PlusOutlined />} onClick={openNew} disabled={loadingProducts || products.length === 0}>
                  新建订单
                </Button>
              ) : null}
            </Space>
          </Space>
          {canEdit && products.length === 0 ? (
            <Typography.Text type="secondary">当前暂无可选商品，请先在商品台账中维护商品数据。</Typography.Text>
          ) : null}
        </Space>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={rows}
          className="data-table"
          pagination={{
            current: page,
            total,
            pageSize: 10,
            onChange: (current) => void loadRows(current, statusText, keyword),
          }}
          columns={columns}
        />
      </Card>

      <Modal
        title={editing ? '编辑订单' : '新建订单'}
        open={editorOpen}
        onCancel={() => setEditorOpen(false)}
        onOk={() => void submitForm()}
        confirmLoading={saving}
        okText={editing ? '保存修改' : '创建订单'}
        cancelText="取消"
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item label="订单号" name="order_no" rules={[{ required: true, message: '请输入订单号' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="商品" name="product_id" rules={[{ required: true, message: '请选择商品' }]}>
            <Select
              loading={loadingProducts}
              placeholder="请选择商品"
              optionFilterProp="label"
              showSearch
              onChange={(val) => syncPayAmount(val)}
              options={products.map((item) => ({
                value: item.id,
                label: `${item.sku} | ${item.name} | ${item.store_code} | ¥${item.price.toFixed(2)}`,
              }))}
            />
          </Form.Item>
          <Form.Item label="门店编码">
            <Input value={selectedProduct?.store_code || editing?.store_code || ''} disabled />
          </Form.Item>
          <Form.Item label="客户名称" name="buyer_name" rules={[{ required: true, message: '请输入客户名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="数量" name="quantity" rules={[{ required: true, message: '请输入数量' }]}>
            <InputNumber min={1} precision={0} style={{ width: '100%' }} onChange={(val) => syncPayAmount(undefined, val)} />
          </Form.Item>
          <Form.Item label="支付金额" name="pay_amount" rules={[{ required: true, message: '请输入支付金额' }]}>
            <InputNumber min={0.01} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="订单状态" name="order_status" rules={[{ required: true, message: '请选择订单状态' }]}>
            <Select options={orderStatusOptions} />
          </Form.Item>
          <Form.Item label="下单时间" name="ordered_at" rules={[{ required: true, message: '请选择下单时间' }]}>
            <Input type="datetime-local" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
