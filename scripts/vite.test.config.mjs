// Vite config for the visual / accessibility scripts: the normal docs config without hot reload
// or file watching, so a file saved while the tests run cannot reload the page being captured.
import base from '../vite.config.js';

export default {
  ...base,
  clearScreen: false,
  logLevel: 'warn',
  server: { ...base.server, hmr: false, watch: null },
};
