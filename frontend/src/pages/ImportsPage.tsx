import { InboxOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, Row, Select, Space, Table, Tag, Typography, Upload } from 'antd';
import type { UploadProps } from 'antd';
import { useEffect, useState } from 'react';

import http, { takeErrMsg } from '../api/http';
import { useAuth } from '../store/auth';

type ImportJob = {
  id: number;
  data_type: string;
  source_name: string;
  clean_notes: string;
  row_count: number;
  ok_count: number;
  state: string;
  created_at: string;
};

const dtypeOptions = [
  { label: '商品数据', value: 'products' },
  { label: '订单数据', value: 'orders' },
  { label: '账号数据', value: 'users' },
];

export function ImportsPage() {
  const { message } = App.useApp();
  const { user } = useAuth();
  const [dtype, setDtype] = useState('products');
  const [records, setRecords] = useState<ImportJob[]>([]);
  const [loading, setLoading] = useState(false);

  const pullData = async () => {
    setLoading(true);
    try {
      const { data } = await http.get<ImportJob[]>('/imports/history');
      setRecords(data);
    } catch (error) {
      message.error(takeErrMsg(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void pullData();
  }, []);

  const uploadProps: UploadProps = {
    name: 'file',
    multiple: false,
    accept: '.csv,.xlsx,.xls',
    customRequest: async (opt) => {
      const body = new FormData();
      body.append('data_type', dtype);
      body.append('file', opt.file as File);
      try {
        await http.post('/imports/upload', body, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        message.success('文件已完成入库');
        opt.onSuccess?.({}, new XMLHttpRequest());
        await pullData();
      } catch (error) {
        const text = takeErrMsg(error);
        message.error(text);
        opt.onError?.(new Error(text));
      }
    },
    showUploadList: true,
  };

  return (
    <div className="page-stack">
      <div className="hero-strip">
        <div>
          <Typography.Title level={2}>数据接入</Typography.Title>
          <Typography.Paragraph>
            上传文件后系统会执行去重、格式规范化与真实入库。
          </Typography.Paragraph>
        </div>
      </div>
      <Row gutter={[18, 18]}>
        <Col xs={24} xl={10}>
          <Card className="glass-card">
            <Space direction="vertical" size={18} style={{ width: '100%' }}>
              <Select options={dtypeOptions} value={dtype} onChange={setDtype} />
              <Upload.Dragger {...uploadProps} disabled={user?.role !== 'admin'}>
                <p className="ant-upload-drag-icon">
                  <InboxOutlined />
                </p>
                <p className="upload-title">拖拽或点击上传文件</p>
                <p className="upload-tip">支持 CSV、Excel，字段名请与系统模板保持一致。</p>
              </Upload.Dragger>
              {user?.role !== 'admin' ? (
                <Typography.Text type="secondary">当前账号仅可查看导入记录。</Typography.Text>
              ) : null}
            </Space>
          </Card>
        </Col>
        <Col xs={24} xl={14}>
          <Card className="glass-card">
            <Space direction="vertical" size={8}>
              <Typography.Title level={5}>建议字段</Typography.Title>
              <Typography.Text>商品：sku、name、category_name、store_code、price、stock_qty、status</Typography.Text>
              <Typography.Text>订单：order_no、sku、buyer_name、store_code、quantity、pay_amount、order_status、ordered_at</Typography.Text>
              <Typography.Text>账号：username、full_name、email、role、store_code</Typography.Text>
            </Space>
          </Card>
        </Col>
      </Row>
      <Card className="glass-card">
        <Space style={{ width: '100%', justifyContent: 'space-between' }}>
          <Typography.Title level={4} style={{ margin: 0 }}>
            入库记录
          </Typography.Title>
          <Button onClick={() => void pullData()}>刷新列表</Button>
        </Space>
        <Table
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 8 }}
          dataSource={records}
          className="data-table"
          columns={[
            { title: '类型', dataIndex: 'data_type' },
            { title: '文件名称', dataIndex: 'source_name' },
            { title: '总行数', dataIndex: 'row_count' },
            { title: '成功行', dataIndex: 'ok_count' },
            {
              title: '状态',
              dataIndex: 'state',
              render: (val: string) => <Tag color="green">{val}</Tag>,
            },
            { title: '清洗说明', dataIndex: 'clean_notes' },
            {
              title: '时间',
              dataIndex: 'created_at',
              render: (val: string) => new Date(val).toLocaleString('zh-CN'),
            },
          ]}
        />
      </Card>
    </div>
  );
}

