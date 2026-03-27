import ReactECharts from 'echarts-for-react';
import { Card, Empty } from 'antd';

type Props = {
  title: string;
  option: Record<string, unknown>;
  empty?: boolean;
};

export function PanelChart({ title, option, empty }: Props) {
  return (
    <Card title={title} className="glass-card">
      {empty ? <Empty description="暂无数据" /> : <ReactECharts option={option} style={{ height: 320 }} />}
    </Card>
  );
}

