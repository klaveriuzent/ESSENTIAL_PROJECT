// Compiled with `tsc --strict --noEmit` by tests/wc/wc.test.js: an app in strict TypeScript must be
// able to use the Web Components package, with typed elements and props.
import { configure, EuiButton } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/button.js';

configure({ components: { Button: { shape: 'round' } }, theme: { primary: '#7c3aed', borderRadius: 8 }, componentSize: 'small' });

const button = document.querySelector('eui-button');
if (button) {
  const isButton: EuiButton = button;
  button.type = 'primary';
  button.loading = true;
  button.classNames = { icon: 'text-danger' };
  const size: 'large' | 'middle' | 'small' | undefined = button.size;
  void isButton;
  void size;
  button.updateComplete.then(() => button.focus());
}

const made = document.createElement('eui-button');
made.htmlType = 'submit';
made.append('Save');
document.body.append(made);

// the config provider element is in the tag map too
const provider = document.querySelector('eui-config-provider');
if (provider) provider.theme = { primary: '#0d6efd' };
