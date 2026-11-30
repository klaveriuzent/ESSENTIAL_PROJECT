/**
 * title: Posisi, panah, dan Dropdown.Button
 * title.en: Placement, arrow, and Dropdown.Button
 * description: placement mengatur posisi menu (bottomLeft, bottom, bottomRight, topLeft, top, topRight); bila tidak muat, menu otomatis pindah ke sisi lain. arrow menambah panah kecil. Dropdown.Button adalah tombol utama dengan panah menu di sampingnya.
 * description.en: placement sets where the menu goes (bottomLeft, bottom, bottomRight, topLeft, top, topRight); if it does not fit, it flips automatically. arrow adds a small pointer. Dropdown.Button is a main button with a menu arrow next to it.
 */
import { Button, Dropdown } from '@/components';

const menu = {
  items: [
    { key: 'draft', label: 'Save as draft' },
    { key: 'template', label: 'Save as template' },
  ],
  onClick: ({ key }) => alert(key),
};

export default function Demo() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {['bottomLeft', 'bottom', 'bottomRight', 'topLeft', 'top', 'topRight'].map((p) => (
          <Dropdown key={p} menu={menu} placement={p} arrow>
            <Button>{p}</Button>
          </Dropdown>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Dropdown.Button type="primary" menu={menu} onClick={() => alert('Submit')}>
          Submit
        </Dropdown.Button>
        <Dropdown.Button menu={menu} onClick={() => alert('Save')}>
          Save
        </Dropdown.Button>
      </div>
    </div>
  );
}
