import '@fontsource-variable/source-sans-3';
import '../index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import DocsApp from './DocsApp.jsx';
import { LangProvider } from './i18n.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LangProvider>
      <DocsApp />
    </LangProvider>
  </StrictMode>
);
