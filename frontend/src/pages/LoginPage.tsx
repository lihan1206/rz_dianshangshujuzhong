import { App, Button, Card, Divider, Form, Input, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';

import http, { takeErrMsg } from '../api/http';
import { useAuth } from '../store/auth';

const loginSchema = z.object({
  username: z.string().min(3, '请输入账号'),
  password: z.string().min(6, '请输入至少 6 位密码'),
});

export function LoginPage() {
  const nav = useNavigate();
  const { message } = App.useApp();
  const { signIn } = useAuth();

  const onFinish = async (raw: { username: string; password: string }) => {
    try {
      const payload = loginSchema.parse(raw);
      const { data } = await http.post('/auth/login', payload);
      signIn(data.access_token, data.user);
      message.success('登录成功');
      nav('/dashboard', { replace: true });
    } catch (error) {
      message.error(takeErrMsg(error));
    }
  };

  return (
    <div className="login-page">
      <div className="login-bg" />
      <Card className="login-card" bordered={false}>
        <Typography.Title level={1} className="login-title">
          电商数据中台可视化分析系统
        </Typography.Title>
        <Form layout="vertical" onFinish={onFinish} autoComplete="off" size="large">
          <Form.Item label="账号" name="username" rules={[{ required: true, message: '请输入账号' }]}>
            <Input placeholder="请输入账号" />
          </Form.Item>
          <Form.Item label="密码" name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password placeholder="请输入密码" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block className="login-btn">
            登录系统
          </Button>
        </Form>
        <Divider />
        <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
          演示账号
        </Typography.Paragraph>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 4 }}>
          管理员：admin / 123456，可查看并执行商品增删改查、数据导入。
        </Typography.Paragraph>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 4 }}>
          运营岗：operator / 123456，可维护本门店商品数据。
        </Typography.Paragraph>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
          分析师：analyst / 123456，仅查看分析结果与台账数据。
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
