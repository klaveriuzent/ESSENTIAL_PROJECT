/**
 * title: Class dan preset
 * title.en: Classes and presets
 * description: Row dan Col menerima className, style, classNames.root, dan atribut lain (id, aria-*, data-*). Class Anda menang atas class bawaan, mis. flex-nowrap mengganti flex-wrap. Lewat ConfigProvider components={{ Col: {...} }} semua kolom bisa mendapat gaya yang sama.
 * description.en: Row and Col take className, style, classNames.root and other attributes (id, aria-*, data-*). Your classes win over the built-in ones, e.g. flex-nowrap replaces flex-wrap. Through ConfigProvider components={{ Col: {...} }} every column can get the same style.
 */
import { Col, ConfigProvider, Row } from '@/components';

export default function Demo() {
  return (
    <ConfigProvider components={{ Col: { className: 'rounded-md bg-primary/10 py-3 text-center' } }}>
      <Row gutter={[12, 12]} className="flex-nowrap overflow-x-auto" aria-label="Item columns">
        <Col span={8}>Office chairs</Col>
        <Col span={8}>Printer toner</Col>
        <Col span={8} className="bg-success/15">
          Safety helmets
        </Col>
      </Row>
    </ConfigProvider>
  );
}
