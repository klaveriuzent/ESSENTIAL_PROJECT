// Library build entry (npm run build:lib -> lib/essential-ui.js + lib/style.css).
// The CSS is emitted as a separate file; apps import it themselves (see the Getting Started guide). The font
// is loaded by that CSS (lib/style.css and lib/tailwind.css @import it), not from here: the JavaScript entry
// imports no CSS, so plain Node (server rendering, tests) can import it.
import './style.css';

export * from './components/index.ts';
