// Strict usage of <eui-modal>, the confirm family and <eui-drawer>.
import { EuiDrawer, EuiModal, modal } from '@klaveriuzent/essential-ui-wc';
import { confirm, error, info, success, warning } from '@klaveriuzent/essential-ui-wc/modal.js';
import '@klaveriuzent/essential-ui-wc/drawer.js';

const dialog = document.querySelector('eui-modal');
if (dialog) {
  const isModal: EuiModal = dialog;
  dialog.open = true;
  dialog.title = 'Approve request';
  dialog.okText = 'Approve';
  dialog.okType = 'primary';
  dialog.confirmLoading = false;
  dialog.footer = null;
  dialog.width = 640;
  dialog.width = '80%';
  dialog.centered = true;
  dialog.closeIcon = false;
  dialog.maskClosable = false;
  dialog.variant = 'classic';
  dialog.okButtonProps = { danger: true };
  dialog.classNames = { body: 'p-0' };
  dialog.locale = { okText: 'Simpan' };
  const variant: 'sectioned' | 'classic' = dialog.variant;
  void isModal;
  void variant;
  dialog.addEventListener('ok', (e) => {
    const detail = (e as CustomEvent<{ waitUntil: (p: Promise<unknown>) => void }>).detail;
    detail.waitUntil(Promise.resolve());
  });
  dialog.addEventListener('cancel', (e) => e.preventDefault());
  dialog.show();
  dialog.close();
}

const made = document.createElement('eui-modal');
made.append('Delete the draft for office chairs?');
document.body.append(made);

const handle = confirm({ title: 'Delete draft?', content: 'PR-0012 will be removed.', okType: 'primary', onOk: () => Promise.resolve() });
handle.update({ content: 'Updated' });
handle.update((current) => ({ title: `${String(current.title)}!` }));
handle.destroy();
info({ title: 'Saved' });
success({ content: document.createElement('div') });
warning({ okCancel: true, variant: 'classic' });
error({ icon: 'circle-x', afterClose: () => undefined });
modal.confirm({ width: 480 });
EuiModal.confirm({ okText: 'Yes' });

const drawer = document.querySelector('eui-drawer');
if (drawer) {
  const isDrawer: EuiDrawer = drawer;
  drawer.open = true;
  drawer.placement = 'left';
  drawer.size = 'large';
  drawer.width = 500;
  drawer.mask = false;
  drawer.extra = 'Draft';
  const placement: 'right' | 'left' | 'top' | 'bottom' = drawer.placement;
  void isDrawer;
  void placement;
  drawer.addEventListener('close', (e) => e.preventDefault());
  drawer.show();
  drawer.close();
}
