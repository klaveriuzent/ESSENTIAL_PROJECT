/**
 * title: Password, TextArea, dan Search
 * title.en: Password, TextArea, and Search
 * description: Input.Password punya tombol lihat/sembunyikan. Input.TextArea untuk teks panjang; autoSize membuatnya tumbuh mengikuti isi. Input.Search memanggil onSearch saat Enter atau tombol diklik; enterButton menampilkan tombol biru.
 * description.en: Input.Password has a show/hide toggle. Input.TextArea is for long text; autoSize makes it grow with the content. Input.Search calls onSearch on Enter or button click; enterButton shows a blue button.
 */
import { useState } from 'react';
import { Input } from '@/components';

export default function Demo() {
  const [searched, setSearched] = useState('');

  return (
    <div className="grid max-w-md gap-3">
      <Input.Password placeholder="Password" />
      <Input.TextArea placeholder="autoSize: type several lines..." autoSize rows={2} />
      <Input.Search placeholder="Search PO" onSearch={setSearched} />
      <Input.Search placeholder="Search vendor" enterButton="Search" onSearch={setSearched} />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">onSearch: {searched || '-'}</p>
    </div>
  );
}
