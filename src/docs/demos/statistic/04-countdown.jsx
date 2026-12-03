/**
 * title: Hitung mundur
 * title.en: Countdown
 * description: Statistic.Countdown menghitung mundur ke value (deadline). format memakai D (hari), HH, mm, ss, SSS (milidetik), dan [teks]; satuan yang tidak ada di format ikut ke satuan di bawahnya. onFinish dipanggil sekali saat mencapai nol (contoh ketiga: 10 detik setelah Reload). Prop Statistic lain (title, prefix, variant tile, ...) tetap berlaku.
 * description.en: Statistic.Countdown counts down to value (a deadline). format uses D (days), HH, mm, ss, SSS (milliseconds), and [text]; a unit missing from the format folds into the next smaller one. onFinish runs once at zero (third example: 10 seconds after Reload). Other Statistic props (title, prefix, variant tile, ...) still apply.
 */
import { Card, Col, Row, Statistic, message } from '@/components';
import { Clock } from 'lucide-react';

const now = Date.now();

export default function Demo() {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
        <Card>
          <Statistic.Countdown title="Tender closes in" value={now + 2 * 864e5 + 5 * 36e5} format="D [days] HH:mm:ss" />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic.Countdown variant="tile" icon={<Clock />} color="warning" title="Approval window" value={now + 3 * 36e5 + 12 * 6e4} />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic.Countdown title="Session ends" value={now + 10e3} format="mm:ss.SSS" onFinish={() => message.info('Countdown finished')} />
        </Card>
      </Col>
    </Row>
  );
}
