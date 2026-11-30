/**
 * title: Pencarian dan pilihan ganda
 * title.en: Search and multiple
 * description: showSearch memungkinkan mengetik untuk menyaring pilihan (filterOption bisa diganti fungsi sendiri). mode="multiple" memilih beberapa nilai sekaligus; value berupa array dan Backspace menghapus pilihan terakhir.
 * description.en: showSearch lets you type to filter the options (filterOption can be your own function). mode="multiple" picks several values; value is an array and Backspace removes the last choice.
 */
import { Select } from '@/components';

const vendors = [
  'PT Sinar Jaya', 'CV Maju Bersama', 'PT Teknik Utama', 'PT Global Supply', 'CV Karya Mandiri', 'PT Nusa Indah',
  'PT Abadi Sentosa', 'CV Berkah Jaya', 'PT Cahaya Logistik', 'PT Delta Mekanik',
].map((v) => ({ label: v, value: v }));

export default function Demo() {
  return (
    <div className="grid max-w-md gap-3">
      <Select options={vendors} showSearch allowClear placeholder="Search a vendor" />
      <Select
        mode="multiple"
        options={vendors}
        allowClear
        placeholder="Choose vendors"
        defaultValue={['PT Sinar Jaya', 'PT Teknik Utama']}
      />
    </div>
  );
}
