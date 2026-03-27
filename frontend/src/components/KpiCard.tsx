import { Card, Typography } from 'antd';

type Props = {
  title: string;
  value: string;
  subText: string;
};

export function KpiCard({ title, value, subText }: Props) {
  return (
    <Card className="glass-card">
      <Typography.Text className="muted-word">{title}</Typography.Text>
      <div className="kpi-value">{value}</div>
      <Typography.Text className="soft-line">{subText}</Typography.Text>
    </Card>
  );
}

