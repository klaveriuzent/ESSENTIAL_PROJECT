import { createPortal as reactCreatePortal } from 'react-dom';
import type { ReactNode, ReactPortal } from 'react';
import { useThemeVars } from './context.ts';

/**
 * Popups render in a portal on <body>, outside the ConfigProvider's wrapper element, so its theme
 * CSS variables would not reach them. React context does reach portals, so this scope reads the
 * nearest theme and puts its variables back on a display: contents wrapper.
 */
function ThemeScope({ children }: { children: ReactNode }) {
  const vars = useThemeVars();
  if (!vars) return children;
  return (
    <div className="contents" style={vars}>
      {children}
    </div>
  );
}

/** Drop-in for react-dom's createPortal that keeps the ConfigProvider theme. */
export function createPortal(node: ReactNode, container: Element | DocumentFragment, key?: string | null): ReactPortal {
  return reactCreatePortal(<ThemeScope>{node}</ThemeScope>, container, key);
}
