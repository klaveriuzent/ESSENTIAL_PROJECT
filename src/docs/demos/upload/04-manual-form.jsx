/**
 * title: Kirim bersama form
 * title.en: Submit together with a form
 * description: beforeUpload yang mengembalikan false menahan upload, jadi file baru dikirim saat form disubmit. Di Form.Item pakai valuePropName="fileList"; maxCount={1} membuat file baru menggantikan yang lama. beforeUpload juga cocok untuk memeriksa ukuran file.
 * description.en: A beforeUpload that returns false holds the upload, so files are sent when the form is submitted. In a Form.Item use valuePropName="fileList"; maxCount={1} makes a new file replace the old one. beforeUpload is also the place to check the file size.
 */
import { useState } from 'react';
import { Upload as UploadIcon } from 'lucide-react';
import { Button, Form, Input, Modal, Upload } from '@/components';

const MAX_MB = 2;

export default function Demo() {
  const [result, setResult] = useState(null);

  const beforeUpload = (file) => {
    if (file.size > MAX_MB * 1024 * 1024) {
      Modal.error({ title: 'File too large', content: `${file.name} is larger than ${MAX_MB} MB.` });
      return Upload.LIST_IGNORE; // do not add it to the list at all
    }
    return false; // keep it in the list, upload later with the form
  };

  return (
    <Form layout="vertical" className="max-w-md" onFinish={(values) => setResult({ ...values, quotation: values.quotation?.map((f) => f.name) })}>
      <Form.Item name="vendor" label="Vendor" rules={[{ required: true }]}>
        <Input />
      </Form.Item>
      <Form.Item
        name="quotation"
        label="Quotation file"
        valuePropName="fileList"
        extra={`PDF, max ${MAX_MB} MB.`}
        rules={[{ required: true, message: 'Please attach the quotation' }]}
      >
        <Upload accept=".pdf" maxCount={1} beforeUpload={beforeUpload}>
          <Button icon={<UploadIcon />}>Choose file</Button>
        </Upload>
      </Form.Item>
      <Button type="primary" htmlType="submit">
        Submit
      </Button>
      {result && <pre className="mt-3 rounded bg-page dark:bg-page-dark p-2 text-xs">{JSON.stringify(result, null, 2)}</pre>}
    </Form>
  );
}
