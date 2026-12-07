/*
 * Screen breakpoints for React; the breakpoint list, the screen store and pickResponsive live in the
 * core package.
 */
import { useSyncExternalStore } from 'react';
import { NO_SCREENS, getScreens, subscribeScreens } from '@klaveriuzent/essential-ui-core/breakpoints.js';
import type { Screens } from '@klaveriuzent/essential-ui-core/breakpoints.js';

export type { Breakpoint, Responsive, Screens } from '@klaveriuzent/essential-ui-core/breakpoints.js';

export { BREAKPOINTS, pickResponsive } from '@klaveriuzent/essential-ui-core/breakpoints.js';

/** { xs, sm, md, lg, xl, xxl }: true for every breakpoint the window is at least as wide as (Grid.useBreakpoint). */
export function useBreakpoint(): Screens {
  return useSyncExternalStore(subscribeScreens, getScreens, () => NO_SCREENS);
}
