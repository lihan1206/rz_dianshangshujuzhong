import { Button, Result } from 'antd';
import { Component, ReactNode } from 'react';

type State = {
  hasError: boolean;
};

export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-wrap">
          <Result
            status="500"
            title="页面暂时不可用"
            subTitle="系统已经拦截异常，请刷新后重试。"
            extra={
              <Button type="primary" onClick={() => window.location.reload()}>
                重新加载
              </Button>
            }
          />
        </div>
      );
    }
    return this.props.children;
  }
}

