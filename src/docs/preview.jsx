// Page inside the iframe: renders a single demo, e.g. preview.html?demo=adminlayout/01-full-page
import '@fontsource-variable/source-sans-3';
import '../index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { findDemo } from './demos.js';

const id = new URLSearchParams(location.search).get('demo');
const demo = findDemo(id);

createRoot(document.getElementById('root')).render(
  <StrictMode>{demo ? <demo.Component /> : <p className="p-4">Demo "{id}" not found.</p>}</StrictMode>
);
