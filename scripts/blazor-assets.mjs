// Copies the Web Components bundle and CSS (packages/wc/dist, from npm run build:wc) into the Blazor
// library's wwwroot, where Blazor serves them as _content/Klaveriuzent.EssentialUI.Blazor/...
import { copyFileSync, existsSync } from 'node:fs';
import process from 'node:process';

const from = new URL('../packages/wc/dist/', import.meta.url);
const to = new URL('../packages/blazor/src/wwwroot/', import.meta.url);
for (const file of ['essential-ui-wc.js', 'style.css']) {
  if (!existsSync(new URL(file, from))) {
    console.error(`packages/wc/dist/${file} is missing: run npm run build:wc first`);
    process.exit(1);
  }
  copyFileSync(new URL(file, from), new URL(file, to));
}
console.log('Blazor wwwroot: essential-ui-wc.js, style.css');
