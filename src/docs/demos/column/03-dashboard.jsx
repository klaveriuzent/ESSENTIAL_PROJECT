/**
 * title: Di dashboard
 * title.en: In a dashboard
 * description: Grafik ditaruh di dalam Card, berdampingan dengan Statistic, dan disusun dengan Row/Col. height mengatur tinggi; legend={{ position: 'bottom' }} memindahkan legenda ke bawah.
 * description.en: Charts go inside a Card next to Statistic tiles, arranged with Row/Col. height sets the height; legend={{ position: 'bottom' }} moves the legend below.
 */
import { Card, Col, Column, Pie, Row, Statistic } from '@/components';
import { requestsByDept, requestsByStatus } from './_data.js';

export default function Demo() {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} sm={8}>
        <Card>
          <Statistic title="Requests this month" value={72} />
        </Card>
      </Col>
      <Col xs={24} sm={8}>
        <Card>
          <Statistic title="Approved" value={52.8} precision={1} suffix="%" />
        </Card>
      </Col>
      <Col xs={24} sm={8}>
        <Card>
          <Statistic title="Avg. approval time" value={2.1} precision={1} suffix="days" />
        </Card>
      </Col>
      <Col xs={24} lg={16}>
        <Card title="Requests by department">
          <Column
            data={requestsByDept}
            xField="month"
            yField="requests"
            colorField="dept"
            stack
            height={240}
            legend={{ position: 'bottom' }}
            aria-label="Requests by department"
          />
        </Card>
      </Col>
      <Col xs={24} lg={8}>
        <Card title="Status this month">
          <Pie
            data={requestsByStatus}
            angleField="count"
            colorField="status"
            innerRadius={0.6}
            height={240}
            legend={{ position: 'bottom' }}
            aria-label="Requests by status"
          />
        </Card>
      </Col>
    </Row>
  );
}
