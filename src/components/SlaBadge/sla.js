import { toDate } from '../../lib/time.js';

/**
 * The state of a deadline at `now` (ms):
 * - remaining  ms until the deadline (negative = overdue); measured at doneAt when the work is finished
 * - elapsed    share of the time from start to deadline used, 0..1+ (null without start)
 * - tone       'ok' | 'warn' (deadline near) | 'over' (passed) | 'done' (finished in time) | 'late' (finished after it)
 *
 * The deadline is near when less than `warnBefore` ms remain; without warnBefore, when `warnAt` (default 75%)
 * of the time since start is used; without start, in the last hour.
 */
export function slaState({ deadline, start, now = Date.now(), warnBefore, warnAt = 0.75, doneAt }) {
  const end = toDate(deadline).getTime();
  const at = doneAt ? toDate(doneAt).getTime() : now;
  const remaining = end - at;
  const from = start != null ? toDate(start).getTime() : null;
  const total = from != null ? end - from : 0;
  const elapsed = total > 0 ? Math.max(0, (at - from) / total) : null;
  let tone;
  if (doneAt) tone = remaining >= 0 ? 'done' : 'late';
  else if (remaining < 0) tone = 'over';
  else if (warnBefore != null) tone = remaining <= warnBefore ? 'warn' : 'ok';
  else if (elapsed != null) tone = elapsed >= warnAt ? 'warn' : 'ok';
  else tone = remaining <= 36e5 ? 'warn' : 'ok';
  return { remaining, elapsed, tone };
}
