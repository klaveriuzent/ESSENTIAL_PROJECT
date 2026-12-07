// Library build entry (npm run build:lib -> lib/essential-ui.js + lib/style.css).
// The CSS is emitted as a separate file; apps import it themselves (see the Getting Started guide).
import './style.css';
// Kept as an external import, so the app's bundler emits the font files instead of base64 inside the CSS.
import '@fontsource-variable/source-sans-3';

export * from './components/index.ts';
