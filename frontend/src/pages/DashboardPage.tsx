import { Card, Col, Row, Skeleton, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';

import http, { takeErrMsg } from '../api/http';
import { KpiCard } from '../components/KpiCard';
import { PanelChart } from '../components/PanelChart';

type DashboardBundle = {
  overview: Array<{ title: string; value: string; sub_text: string }>;
  trend: Array<{ biz_date: string; total_revenue: number; total_orders: number }>;
  status_pie: Array<{ name: string; value: number }>;
  top_products: Array<{ name: string; sales_amount: number }>;
  grow_text: string;
};

export function DashboardPage() {
  const [bundle, setBundle] = useState<DashboardBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');

  useEffect(() => {
    const run = async () => {
      try {
        const { data } = await http.get<DashboardBundle>('/dashboard/bundle');
        setBundle(data);
      } catch (error) {
        setLoadErr(takeErrMsg(error));
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, []);

  const lineOption = useMemo(
    () => ({
      tooltip: { trigger: 'axis' },
      legend: { data: ['销售额', '订单量'] },
      xAxis: { type: 'category', data: bundle?.trend.map((item) => item.biz_date) || [] },
      yAxis: [{ type: 'value', name: '销售额' }, { type: 'value', name: '订单量' }],
      series: [
        {
          name: '销售额',
          type: 'line',
          smooth: true,
          data: bundle?.trend.map((item) => item.total_revenue) || [],
          lineStyle: { width: 4, color: '#0f766e' },
          areaStyle: { color: 'rgba(15,118,110,0.12)' },
        },
        {
          name: '订单量',
          type: 'bar',
          yAxisIndex: 1,
          data: bundle?.trend.map((item) => item.total_orders) || [],
          itemStyle: { color: '#f59e0b' },
        },
      ],
    }),
    [bundle],
  );

  const pieOption = useMemo(
    () => ({
      tooltip: { trigger: 'item' },
      series: [
        {
          type: 'pie',
          radius: ['40%', '70%'],
          itemStyle: { borderRadius: 12, borderColor: '#fff', borderWidth: 4 },
          label: { formatter: '{b}\n{c} 单' },
          data: bundle?.status_pie || [],
        },
      ],
    }),
    [bundle],
  );

  const barOption = useMemo(
    () => ({
      tooltip: { trigger: 'axis' },
      grid: { left: 24, right: 24, top: 24, bottom: 40, containLabel: true },
      xAxis: {
        type: 'category',
        axisLabel: { interval: 0, rotate: 20 },
        data: bundle?.top_products.map((item) => item.name) || [],
      },
      yAxis: { type: 'value', name: '销售额' },
      series: [
        {
          type: 'bar',
          data: bundle?.top_products.map((item) => item.sales_amount) || [],
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: '#14b8a6' },
                { offset: 1, color: '#0f766e' },
              ],
            },
            borderRadius: [12, 12, 0, 0],
          },
        },
      ],
    }),
    [bundle],
  );

  if (loading) {
    return <Skeleton active paragraph={{ rows: 12 }} className="panel-skeleton" />;
  }

  if (!bundle) {
    return (
      <Card className="glass-card">
        <Typography.Text type="danger">{loadErr || '看板加载失败'}</Typography.Text>
      </Card>
    );
  }

  return (
    <div className="page-stack">
      <div className="hero-strip">
        <div>
          <Typography.Title level={2}>经营看板</Typography.Title>
          <Typography.Paragraph>{bundle.grow_text}</Typography.Paragraph>
        </div>
      </div>
      <Row gutter={[18, 18]}>
        {bundle.overview.map((item) => (
          <Col xs={24} sm={12} xl={6} key={item.title}>
            <KpiCard title={item.title} value={item.value} subText={item.sub_text} />
          </Col>
        ))}
      </Row>
      <Row gutter={[18, 18]}>
        <Col xs={24} xl={14}>
          <PanelChart title="销售趋势" option={lineOption} empty={bundle.trend.length === 0} />
        </Col>
        <Col xs={24} md={12} xl={10}>
          <PanelChart title="订单状态分布" option={pieOption} empty={bundle.status_pie.length === 0} />
        </Col>
        <Col xs={24}>
          <PanelChart title="商品销售排行" option={barOption} empty={bundle.top_products.length === 0} />
        </Col>
      </Row>
    </div>
  );
}

