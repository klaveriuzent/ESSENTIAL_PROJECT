/**
 * title: Pencarian dan pilihan ganda
 * title.en: Search and multiple
 * description: showSearch memungkinkan mengetik untuk menyaring pilihan (filterOption bisa diganti fungsi sendiri). mode="multiple" memilih beberapa nilai sekaligus; value berupa array dan Backspace menghapus pilihan terakhir.
 * description.en: showSearch lets you type to filter the options (filterOption can be your own function). mode="multiple" picks several values; value is an array and Backspace removes the last choice.
 */
import { Select } from '@/components';

const vendors = [
  'PT Alfa Jaya', 'CV Echo Bersama', 'PT Bravo Teknik', 'PT Delta Supply', 'CV Mike Mandiri', 'PT Kilo Indah',
  'PT Uniform Sentosa', 'CV Zulu Jaya', 'PT Xray Logistik', 'PT Golf Mekanik',
].map((v) => ({ label: v, value: v }));

export default function Demo() {
  return (
    <div className="grid max-w-md gap-3">
      <Select options={vendors} showSearch allowClear placeholder="Search a vendor" aria-label="Vendor" />
      <Select
        mode="multiple"
        options={vendors}
        allowClear
        placeholder="Choose vendors"
        aria-label="Vendors"
        defaultValue={['PT Alfa Jaya', 'PT Bravo Teknik']}
      />
    </div>
  );
}
