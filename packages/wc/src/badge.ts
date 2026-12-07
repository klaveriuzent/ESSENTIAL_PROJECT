/*
 * <eui-badge>: the Badge component as a custom element.
 *   <eui-badge count="5"><eui-button icon="bell" aria-label="Notifications"></eui-button></eui-badge>
 *   <eui-badge count="120" overflow-count="99"></eui-badge>
 *   <eui-badge dot color="success"><span>Approvals</span></eui-badge>
 * Children are wrapped and the count or dot sits on their top-right corner; without children the
 * badge stands alone. The count may also be content with slot="count".
 * Props: count (number or short text), dot, color (theme or preset name, or any CSS color),
 * overflow-count, show-zero, title (tooltip; taken off the host).
 * Parts: root, indicator (the corner holder when wrapping), count, dot (data-slot="badge", "badge-count", ...).
 * No events.
 */
import { BADGE_PARTS, badgeCountText, badgeHidden, badgeIndicatorLook } from '@klaveriuzent/essential-ui-core/recipes/badge.js';
import { EuiElement } from './base.ts';
import type { ElementProps, PropDefs } from './base.ts';
import { h, setAttrs } from './dom.ts';

export class EuiBadge extends EuiElement {
  static override part = 'badge';
  static override preset = 'Badge';
  static override props = {
    // JSON so count="5" is the number 5 (overflow, zero) and count="New" stays text
    count: { type: 'json', tsType: 'number | string' },
    dot: { type: 'boolean', default: false },
    color: { type: 'string', default: 'danger' },
    overflowCount: { type: 'number', attribute: 'overflow-count', default: 99 },
    showZero: { type: 'boolean', attribute: 'show-zero', default: false },
    title: { type: 'string', consume: true },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare count: number | string | undefined;
  declare dot: boolean;
  declare color: string;
  declare overflowCount: number;
  declare showZero: boolean;

  // Internal state, made on the first render
  declare _root: HTMLSpanElement | undefined;
  /** the corner holder when wrapping */
  declare _corner: HTMLSpanElement;
  declare _count: HTMLSpanElement;
  declare _dot: HTMLSpanElement;
  declare _text: Text;
  declare _value: HTMLSpanElement;

  override render(p: ElementProps<typeof EuiBadge>): void {
    if (!this._root) {
      this._root = h('span');
      this._corner = this.mark(h('span'));
      this._count = this.mark(h('span'));
      this._dot = this.mark(h('span'));
      this._text = this.mark(document.createTextNode(''));
      // the number, in a box trimmed to the digits so the pill centers them exactly (see BADGE_PARTS.value)
      this._value = this.mark(h('span', { className: BADGE_PARTS.value }, [this._text]));
      this.slotTarget('default', this._root);
      this.slotTarget('count', this._count);
    }
    const part = this.parts(p);
    const wraps = this.hasSlotted('default');
    const countSlotted = this.hasSlotted('count');
    const count = countSlotted ? {} : p.count;
    const hidden = badgeHidden({ count, dot: p.dot, showZero: p.showZero });
    const indicator = hidden ? null : p.dot ? this._dot : this._count;

    if (!wraps && !indicator) {
      this.drop(this._root);
      return;
    }
    this.own(this._root);
    this.applyPart(this._root, part('root', wraps ? BADGE_PARTS.rootWrapping : BADGE_PARTS.root));

    for (const el of [this._dot, this._count]) if (el !== indicator) el.remove();
    if (indicator) {
      const look = badgeIndicatorLook({ color: p.color, dot: p.dot, wraps });
      this.applyPart(indicator, part(p.dot ? 'dot' : 'count', look.className, look.style));
      if (p.dot) setAttrs(indicator, { title: p.title ?? null });
      else {
        setAttrs(indicator, { title: p.title ?? (countSlotted || typeof p.count === 'object' ? null : String(p.count)) });
        if (countSlotted) this._value.remove();
        else {
          this._text.data = String(badgeCountText(p.count, p.overflowCount));
          if (this._count.firstChild !== this._value) this._count.prepend(this._value);
        }
      }
    }
    // wrapping: the content first, then the corner holder; standing alone: only the count / dot
    const parent = wraps ? this._corner : this._root;
    if (indicator && indicator.parentNode !== parent) parent.append(indicator);
    if (wraps && indicator) {
      this.applyPart(this._corner, part('indicator', BADGE_PARTS.indicator));
      if (this._root.lastChild !== this._corner) this._root.append(this._corner);
    } else this._corner.remove();
  }
}

EuiBadge.define('eui-badge');
