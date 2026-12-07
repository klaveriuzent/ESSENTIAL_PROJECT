/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian hasil (root, image, icon, code, title, subtitle, extra, content). Kelas padding di className mengganti semua padding bawaan. Di status 403 / 404 / 500, icon mengganti lencana di atas angka.
 * description.en: classNames and styles style the parts of the result (root, image, icon, code, title, subtitle, extra, content). A padding class in className replaces all the built-in padding. On status 403 / 404 / 500, icon replaces the badge on top of the number.
 */
import { Button, FileTextIcon, Result } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Result
        status="success"
        title="Request submitted"
        subTitle="PR-0012 office chairs is waiting for approval."
        extra={<Button type="primary">Open request</Button>}
        className="rounded-lg border border-line p-6 dark:border-line-dark"
        classNames={{ icon: 'rounded-full', title: 'text-lg', extra: 'mt-4' }}
      />
      <Result
        status="404"
        icon={<FileTextIcon />}
        title="Document not found"
        subTitle="The purchase order may have been removed."
        className="py-6"
        classNames={{ code: 'text-ink/5 dark:text-ink-dark/5' }}
        styles={{ title: { letterSpacing: '0.01em' } }}
      />
    </div>
  );
}
