// Compiled with `tsc --strict --noEmit` by tests/vue/vue.test.js: a Vue app in strict TypeScript must be
// able to use the Vue package with typed props, v-model props and events.
import { createApp, defineComponent, h, ref } from 'vue';
import EssentialUI, { EuiButton, EuiInput, EuiModal, EuiSelect, EuiTable, EuiTabs, configure } from '@klaveriuzent/essential-ui-vue';

const vendor = ref<string>('');
const open = ref(false);
const active = ref('general');
const selected = ref<(string | number)[]>([]);

const Page = defineComponent({
  setup() {
    return () => [
      h(EuiButton, { type: 'primary', htmlType: 'submit', loading: false, onClick: () => (open.value = true) }, () => 'Save'),
      h(EuiInput, { modelValue: vendor.value, 'onUpdate:modelValue': (v: string) => (vendor.value = v), placeholder: 'Vendor name' }),
      h(EuiSelect, { options: [{ value: 'a', label: 'PT Alfa Jaya' }], onChange: (detail: { value: unknown }) => console.log(detail.value) }),
      h(EuiTabs, { items: [{ key: 'general', label: 'General' }], activeKey: active.value, 'onUpdate:activeKey': (k: string) => (active.value = k) }),
      h(EuiTable, { dataSource: [{ key: 1, vendor: 'CV Beta Mandiri' }], columns: [{ title: 'Vendor', dataIndex: 'vendor' }], selectedRowKeys: selected.value }),
      h(EuiModal, { open: open.value, 'onUpdate:open': (v: boolean) => (open.value = v), title: 'Confirm' }, () => 'Sure?'),
    ];
  },
});

configure({ theme: { primary: '#7c3aed' } });
createApp(Page).use(EssentialUI, { componentSize: 'small' });

// event details are typed from the element's static events (no cast): detail.value is a SelectValue
h(EuiSelect, { onChange: (detail) => console.log(detail.value satisfies string | number | (string | number)[] | null | undefined), 'onOpen-change': (detail) => detail.open satisfies boolean });
// @ts-expect-error the detail is typed (not any): a select's change detail has no checked
h(EuiSelect, { onChange: (detail) => detail.checked });

// a wrong choice is a type error
// @ts-expect-error 'banana' is not a button type
h(EuiButton, { type: 'banana' });

// a template ref exposes the element, focus() and blur()
type ButtonInstance = InstanceType<typeof EuiButton>;
declare const button: ButtonInstance;
const host: HTMLElement | null = button.el;
button.focus({ preventScroll: true });
void host;
