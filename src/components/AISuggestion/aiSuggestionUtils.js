/*
 * Helpers for AISuggestion, kept free of React so tests/aiSuggestion.test.js can run them.
 */

/** "92%" for 0.92; null without a confidence. */
export const percent = (confidence) => (confidence == null || Number.isNaN(Number(confidence)) ? null : `${Math.round(Number(confidence) * 100)}%`);

const text = (v) => (v == null ? '' : String(v));

/**
 * Whether Tab in the bound field should take the suggestion: plain Tab (no Shift / Ctrl / Alt),
 * the field empty or holding the start of the suggestion, and the suggestion not already there.
 */
export function acceptsOnTab(event, fieldValue, suggestion) {
  if (event.key !== 'Tab' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return false;
  const typed = text(fieldValue).trim().toLowerCase();
  const target = text(suggestion).toLowerCase();
  if (!target || typed === target) return false;
  return typed === '' || target.startsWith(typed);
}

/** The part of the suggestion still to type after what is in the field ("PT Si" -> "nar Komputindo"). */
export function completionOf(fieldValue, suggestion) {
  const typed = text(fieldValue);
  const target = text(suggestion);
  if (!typed || !target.toLowerCase().startsWith(typed.toLowerCase())) return '';
  return target.slice(typed.length);
}

/** Items of a group not yet accepted or dismissed, in order. */
export const remaining = (items, decided) => items.filter((item) => !decided[item.key]);
