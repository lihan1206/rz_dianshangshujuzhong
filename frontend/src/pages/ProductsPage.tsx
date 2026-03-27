import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Form, Input, InputNumber, Modal, Select, Space, Table, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import type { ColumnsType } from 'antd/es/table';
import { ZodError, z } from 'zod';

import http, { takeErrMsg } from '../api/http';
import { useAuth } from '../store/auth';

type ProductItem = {
  id: number;
  sku: string;
  name: string;
  category_name: string;
  store_code: string;
  price: number;
  stock_qty: number;
  status: string;
  updated_at: string;
};

const prodSchema = z.object({
  sku: z.string().min(3, '请填写商品编码'),
  name: z.string().min(2, '请填写商品名称'),
  category_name: z.string().min(2, '请填写分类'),
  store_code: z.string().min(2, '请填写门店编码'),
  price: z.number().positive('价格必须大于 0'),
  stock_qty: z.number().int().min(0, '库存不能为负数'),
  status: z.string().min(2, '请填写商品状态'),
});

export function ProductsPage() {
  const { modal, message } = App.useApp();
  const { user } = useAuth();
  const [rows, setRows] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<ProductItem | null>(null);
  const [form] = Form.useForm();

  const canEdit = user?.role === 'admin' || user?.role === 'operator';
  const lockStoreCode = user?.role === 'operator';
  const permissionText =
    user?.role === 'admin'
      ? '当前账号为管理员，可新增、编辑、删除全部门店商品。'
      : user?.role === 'operator'
        ? `当前账号为运营岗，可新增、编辑、删除本门店商品（${user.store_code || '未分配门店'}）。`
        : '当前账号为分析师，仅可查看商品台账；如需增删改查，请切换管理员或运营岗账号。';

  const loadRows = async (nextPage = page, nextKw = keyword) => {
    setLoading(true);
    try {
      const { data } = await http.get('/products', {
        params: {
          page: nextPage,
          page_size: 10,
          keyword: nextKw || undefined,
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

  useEffect(() => {
    void loadRows(1);
  }, []);

  const openNew = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ status: '在售', stock_qty: 0, store_code: lockStoreCode ? user?.store_code : undefined });
    setEditorOpen(true);
  };

  const openEdit = (row: ProductItem) => {
    setEditing(row);
    form.setFieldsValue({
      ...row,
      store_code: lockStoreCode ? user?.store_code || row.store_code : row.store_code,
    });
    setEditorOpen(true);
  };

  const submitForm = async () => {
    try {
      const raw = await form.validateFields();
      const body = prodSchema.parse(raw);
      setSaving(true);
      if (editing) {
        await http.put(`/products/${editing.id}`, body);
        message.success('商品信息已更新');
      } else {
        await http.post('/products', body);
        message.success('商品已创建');
      }
      setEditorOpen(false);
      await loadRows(1);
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

  const askDelete = (row: ProductItem) => {
    modal.confirm({
      title: '确认删除该商品吗',
      content: `删除后将无法恢复：${row.name}`,
      okText: '确认删除',
      cancelText: '暂不删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await http.delete(`/products/${row.id}`);
          message.success('商品已删除');
          await loadRows(1);
        } catch (error) {
          message.error(takeErrMsg(error));
        }
      },
    });
  };

  const columns: ColumnsType<ProductItem> = [
    { title: '商品编码', dataIndex: 'sku' },
    { title: '商品名称', dataIndex: 'name' },
    { title: '分类', dataIndex: 'category_name' },
    { title: '门店编码', dataIndex: 'store_code' },
    {
      title: '售价',
      dataIndex: 'price',
      render: (val: number) => `¥${val.toFixed(2)}`,
    },
    { title: '库存', dataIndex: 'stock_qty' },
    {
      title: '状态',
      dataIndex: 'status',
      render: (val: string) => <Tag color={val === '热销' ? 'volcano' : 'cyan'}>{val}</Tag>,
    },
    {
      title: '最近更新',
      dataIndex: 'updated_at',
      render: (val: string) => new Date(val).toLocaleString('zh-CN'),
    },
  ];

  if (canEdit) {
    columns.push({
      title: '操作',
      key: 'action',
      render: (_: unknown, row: ProductItem) => (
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
          <Typography.Title level={2}>商品台账</Typography.Title>
          <Typography.Paragraph>维护商品基础信息，并与订单分析结果联动。</Typography.Paragraph>
        </div>
      </div>
      <Card className="glass-card">
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Alert
            type={canEdit ? 'info' : 'warning'}
            showIcon
            message="商品台账权限说明"
            description={permissionText}
          />
          <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
            <Space wrap>
              <Input.Search
                placeholder="搜索商品名称或编码"
                allowClear
                enterButton="查询"
                onSearch={(val) => {
                  setKeyword(val);
                  void loadRows(1, val);
                }}
                style={{ width: 320 }}
              />
            </Space>
            {canEdit ? (
              <Button type="primary" icon={<PlusOutlined />} onClick={openNew}>
                新建商品
              </Button>
            ) : null}
          </Space>
        </Space>
        <Table
          rowKey="id"
          dataSource={rows}
          loading={loading}
          className="data-table"
          pagination={{
            current: page,
            total,
            pageSize: 10,
            onChange: (current) => void loadRows(current),
          }}
          columns={columns}
        />
      </Card>

      <Modal
        title={editing ? '编辑商品' : '新建商品'}
        open={editorOpen}
        onCancel={() => setEditorOpen(false)}
        onOk={() => void submitForm()}
        confirmLoading={saving}
        okText={editing ? '保存修改' : '创建商品'}
        cancelText="取消"
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item label="商品编码" name="sku" rules={[{ required: true, message: '请输入商品编码' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="商品名称" name="name" rules={[{ required: true, message: '请输入商品名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="商品分类" name="category_name" rules={[{ required: true, message: '请输入商品分类' }]}>
            <Input />
          </Form.Item>
          <Form.Item label="门店编码" name="store_code" rules={[{ required: true, message: '请输入门店编码' }]}>
            <Input disabled={lockStoreCode} placeholder={lockStoreCode ? '运营岗固定为当前门店' : '请输入门店编码'} />
          </Form.Item>
          <Form.Item label="售价" name="price" rules={[{ required: true, message: '请输入售价' }]}>
            <InputNumber min={0.01} precision={2} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="库存" name="stock_qty" rules={[{ required: true, message: '请输入库存' }]}>
            <InputNumber min={0} precision={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="状态" name="status" rules={[{ required: true, message: '请输入状态' }]}>
            <Select
              options={[
                { label: '在售', value: '在售' },
                { label: '热销', value: '热销' },
                { label: '待上架', value: '待上架' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
