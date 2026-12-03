// Page inside the iframe: renders a single demo, e.g. preview.html?demo=adminlayout/01-full-page
// Only that demo's chunk is downloaded, not the whole docs.
import '@fontsource-variable/source-sans-3';
import '../index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loadDemo } from './demos.js';
import { followTheme } from './theme.js';

followTheme();

const id = new URLSearchParams(location.search).get('demo');
const root = createRoot(document.getElementById('root'));

loadDemo(id).then((demo) =>
  root.render(<StrictMode>{demo ? <demo.Component /> : <p className="p-4">Demo "{id}" not found.</p>}</StrictMode>)
);
