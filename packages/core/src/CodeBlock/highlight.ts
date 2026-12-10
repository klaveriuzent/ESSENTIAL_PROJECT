/*
 * A small, dependency-free code highlighter for CodeBlock. It only splits text into typed pieces; the
 * components put each piece in its own text node, never into innerHTML, so code is always shown as
 * text (a `<script>` in a sample cannot run). The rules are deliberately simple: good enough for short
 * samples in docs and apps, not a full parser.
 */

/** Kind of a piece of code (each gets its own color). */
export type CodeTokenType = 'plain' | 'comment' | 'string' | 'keyword' | 'number' | 'tag' | 'attr' | 'function';

export interface CodeToken {
  type: CodeTokenType;
  text: string;
}

/** The languages with highlighting; other names (or none) show plain text. */
export type CodeLanguage = 'js' | 'ts' | 'jsx' | 'tsx' | 'html' | 'xml' | 'vue' | 'razor' | 'css' | 'json' | 'csharp' | 'bash' | 'text';

const ALIASES: Record<string, CodeLanguage> = {
  javascript: 'js',
  mjs: 'js',
  cjs: 'js',
  typescript: 'ts',
  svg: 'xml',
  svelte: 'html',
  cshtml: 'razor',
  blazor: 'razor',
  cs: 'csharp',
  'c#': 'csharp',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  powershell: 'bash',
  ps1: 'bash',
  plain: 'text',
  txt: 'text',
};

/** The language a name stands for ('TypeScript', 'tsx', 'c#', ...); 'text' when unknown. */
export function codeLanguage(name: unknown): CodeLanguage {
  const n = String(name ?? '')
    .trim()
    .toLowerCase();
  if (ALIASES[n]) return ALIASES[n];
  return (['js', 'ts', 'jsx', 'tsx', 'html', 'xml', 'vue', 'razor', 'css', 'json', 'csharp', 'bash', 'text'] as string[]).includes(n) ? (n as CodeLanguage) : 'text';
}

/** A rule: a sticky regex and the type it gives (a function may choose from the match). */
type Rule = [RegExp, CodeTokenType | ((match: string, code: string, end: number) => CodeTokenType)];

const words = (list: string): RegExp => new RegExp(`\\b(?:${list.trim().split(/\s+/).join('|')})\\b`, 'y');

const JS_KEYWORDS = words(`
  as async await break case catch class const continue debugger default delete do else enum export extends
  false finally for from function get if implements import in instanceof interface let new null of private
  protected public readonly return satisfies set static super switch this throw true try type typeof undefined
  var void while with yield`);
const CS_KEYWORDS = words(`
  abstract as async await base bool break byte case catch char class const continue decimal default delegate
  do double else enum event explicit extern false finally fixed float for foreach get if implicit in init int
  interface internal is lock long namespace new null object operator out override params partial private
  protected public readonly record ref required return sbyte sealed set short sizeof static string struct
  switch this throw true try typeof uint ulong unchecked unsafe ushort using var virtual void volatile when
  where while with yield`);
const BASH_KEYWORDS = words(`if then else elif fi for while until do done case esac in function return export local
  set unset source alias echo cd exit`);

const NUMBER = /\b(?:0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)[a-zA-Z]*\b/y;
const DQ = /"(?:[^"\\\n]|\\.)*"?/y;
const SQ = /'(?:[^'\\\n]|\\.)*'?/y;
const BLOCK_COMMENT = /\/\*[\s\S]*?(?:\*\/|$)/y;
const LINE_COMMENT = /\/\/[^\n]*/y;
// an identifier right before "(" is a function call or declaration
const CALL = /[A-Za-z_$][\w$]*(?=\s*\()/y;

const JS_RULES: Rule[] = [
  [BLOCK_COMMENT, 'comment'],
  [LINE_COMMENT, 'comment'],
  [/`(?:[^`\\]|\\[\s\S])*`?/y, 'string'],
  [DQ, 'string'],
  [SQ, 'string'],
  [JS_KEYWORDS, 'keyword'],
  [NUMBER, 'number'],
  [CALL, 'function'],
  [/[A-Za-z_$][\w$]*/y, 'plain'],
];

/**
 * Whether a ">" closes a JSX tag, given the text before it: an open `<Name` (or `<` of a fragment)
 * with no ">" since, not an arrow "=>", and not inside an unclosed `{ ... }` expression.
 */
function jsxTagEnd(before: string): boolean {
  if (before.endsWith('=')) return false;
  // attributes may hold closed { ... } expressions (with arrows or comparisons inside)
  return /<\/?(?:[A-Za-z][\w.:-]*(?:\s(?:[^<>{}]|\{[^{}]*\})*)?)?$/.test(before);
}

/** JSX / TSX: tags and their attribute names on top of the script rules. */
const JSX_RULES: Rule[] = [
  [BLOCK_COMMENT, 'comment'],
  [LINE_COMMENT, 'comment'],
  [/<\/?(?=[A-Za-z>])[\w.:-]*/y, 'tag'],
  [/\/?>/y, (m, code, end) => (jsxTagEnd(code.slice(Math.max(0, end - 400), end - m.length)) ? 'tag' : 'plain')],
  [/[\w-]+(?==[{"'])/y, 'attr'],
  ...JS_RULES,
];

const CS_RULES: Rule[] = [
  [BLOCK_COMMENT, 'comment'],
  [LINE_COMMENT, 'comment'],
  [/[$@]{1,2}"(?:[^"]|"")*"?/y, 'string'],
  [DQ, 'string'],
  [/'(?:[^'\\\n]|\\.)'/y, 'string'],
  [/#[a-z]+[^\n]*/y, 'keyword'],
  [CS_KEYWORDS, 'keyword'],
  [NUMBER, 'number'],
  [CALL, 'function'],
  [/[A-Za-z_][\w]*/y, 'plain'],
];

const CSS_RULES: Rule[] = [
  [BLOCK_COMMENT, 'comment'],
  [DQ, 'string'],
  [SQ, 'string'],
  [/@[\w-]+/y, 'keyword'],
  [/#[\da-fA-F]{3,8}\b/y, 'number'],
  [/-?\b\d+(?:\.\d+)?(?:%|[a-z]+)?/y, 'number'],
  [/--?[A-Za-z][\w-]*(?=\s*:)/y, 'attr'],
  [/[A-Za-z][\w-]*(?=\s*:[^:])/y, 'attr'],
  [/[\w-]+(?=\()/y, 'function'],
  [/[A-Za-z_][\w-]*/y, 'plain'],
];

const JSON_RULES: Rule[] = [
  [/"(?:[^"\\\n]|\\.)*"(?=\s*:)/y, 'attr'],
  [DQ, 'string'],
  [/\b(?:true|false|null)\b/y, 'keyword'],
  [/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/y, 'number'],
];

const BASH_RULES: Rule[] = [
  [/(?<![^\s;|&(])#[^\n]*/y, 'comment'],
  [DQ, 'string'],
  [SQ, 'string'],
  [/\$\{[^}\n]*\}?|\$[\w@*#?$!-]+/y, 'tag'],
  [/(?<![\w-])--?[A-Za-z][\w-]*/y, 'attr'],
  [BASH_KEYWORDS, 'keyword'],
  [NUMBER, 'number'],
  [/[A-Za-z_][\w.-]*/y, 'plain'],
];

/** Runs the rules over `code` from `start` to `end`, adding tokens to `out`. */
function scan(code: string, rules: Rule[], out: CodeToken[], start = 0, end = code.length): void {
  let i = start;
  let plain = '';
  const flush = () => {
    if (plain) push(out, 'plain', plain);
    plain = '';
  };
  outer: while (i < end) {
    for (const [re, type] of rules) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m[0] && i + m[0].length <= end) {
        const t = typeof type === 'function' ? type(m[0], code, i + m[0].length) : type;
        if (t === 'plain') plain += m[0];
        else {
          flush();
          push(out, t, m[0]);
        }
        i += m[0].length;
        continue outer;
      }
    }
    plain += code[i];
    i++;
  }
  flush();
}

/** Adds a token, joining it to the previous one of the same type. */
function push(out: CodeToken[], type: CodeTokenType, text: string): void {
  const last = out[out.length - 1];
  if (last && last.type === type) last.text += text;
  else out.push({ type, text });
}

/** Markup (HTML, XML, Vue templates, Razor): tags, attribute names, values, comments; script/style inside are scanned as JS/CSS. */
function scanMarkup(code: string, out: CodeToken[], razor: boolean): void {
  let i = 0;
  while (i < code.length) {
    if (code.startsWith('<!--', i)) {
      const close = code.indexOf('-->', i + 4);
      const stop = close < 0 ? code.length : close + 3;
      push(out, 'comment', code.slice(i, stop));
      i = stop;
      continue;
    }
    if (razor && code[i] === '@') {
      // @code { ... } / @functions { ... }: the block is C#; @expr is a keyword-colored expression
      const block = /@(?:code|functions)\s*\{/y;
      block.lastIndex = i;
      if (block.exec(code)) {
        const open = block.lastIndex - 1;
        const close = matchBrace(code, open);
        push(out, 'keyword', code.slice(i, open));
        push(out, 'plain', '{');
        scan(code, CS_RULES, out, open + 1, close);
        if (close < code.length) push(out, 'plain', '}');
        i = Math.min(code.length, close + 1);
        continue;
      }
      const expr = /@[\w.]+/y;
      expr.lastIndex = i;
      const m = expr.exec(code);
      if (m) {
        push(out, 'keyword', m[0]);
        i += m[0].length;
        continue;
      }
    }
    const open = /<\/?[A-Za-z][\w.:-]*/y;
    open.lastIndex = i;
    const tag = open.exec(code);
    if (tag) {
      push(out, 'tag', tag[0]);
      i += tag[0].length;
      // attributes up to the closing > of the tag
      while (i < code.length && code[i] !== '>' && !code.startsWith('/>', i)) {
        const quote = code[i] === '"' || code[i] === "'" ? code[i] : '';
        if (quote) {
          const close = code.indexOf(quote, i + 1);
          const stop = close < 0 ? code.length : close + 1;
          push(out, 'string', code.slice(i, stop));
          i = stop;
          continue;
        }
        const name = /[^\s=>/"']+/y;
        name.lastIndex = i;
        const n = name.exec(code);
        if (n) {
          push(out, 'attr', n[0]);
          i += n[0].length;
          continue;
        }
        push(out, 'plain', code[i]);
        i++;
      }
      const end = code.startsWith('/>', i) ? 2 : code[i] === '>' ? 1 : 0;
      if (end) push(out, 'tag', code.slice(i, i + end));
      i += end;
      // the body of <script> / <style> in its own language
      const name = tag[0].slice(1).toLowerCase();
      if (name === 'script' || name === 'style') {
        const closeAt = code.toLowerCase().indexOf(`</${name}`, i);
        const stop = closeAt < 0 ? code.length : closeAt;
        scan(code, name === 'script' ? JS_RULES : CSS_RULES, out, i, stop);
        i = stop;
      }
      continue;
    }
    // text up to the next tag, comment or Razor expression
    let j = i + 1;
    while (j < code.length && code[j] !== '<' && !(razor && code[j] === '@')) j++;
    push(out, 'plain', code.slice(i, j));
    i = j;
  }
}

/** Index of the brace that closes the one at `open` (or the end of the code). */
function matchBrace(code: string, open: number): number {
  let depth = 0;
  for (let i = open; i < code.length; i++) {
    if (code[i] === '{') depth++;
    else if (code[i] === '}' && --depth === 0) return i;
  }
  return code.length;
}

/** Splits code into typed pieces for coloring. Joined, the pieces are exactly the code. */
export function highlightCode(code: unknown, language?: unknown): CodeToken[] {
  const text = typeof code === 'string' ? code : code == null ? '' : String(code);
  const lang = codeLanguage(language);
  const out: CodeToken[] = [];
  if (!text) return out;
  switch (lang) {
    case 'js':
    case 'ts':
      scan(text, JS_RULES, out);
      break;
    case 'jsx':
    case 'tsx':
      scan(text, JSX_RULES, out);
      break;
    case 'csharp':
      scan(text, CS_RULES, out);
      break;
    case 'css':
      scan(text, CSS_RULES, out);
      break;
    case 'json':
      scan(text, JSON_RULES, out);
      break;
    case 'bash':
      scan(text, BASH_RULES, out);
      break;
    case 'html':
    case 'xml':
    case 'vue':
      scanMarkup(text, out, false);
      break;
    case 'razor':
      scanMarkup(text, out, true);
      break;
    default:
      push(out, 'plain', text);
  }
  return out;
}

/** The pieces split into lines (a piece that spans lines is cut at each line break). */
export function codeLines(tokens: readonly CodeToken[]): CodeToken[][] {
  const lines: CodeToken[][] = [[]];
  for (const t of tokens) {
    const parts = t.text.split('\n');
    parts.forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines[lines.length - 1].push({ type: t.type, text: part });
    });
  }
  return lines;
}

/**
 * Line numbers from a list or a text such as "1, 3-5" (1-based). Invalid parts are skipped; at most
 * `max` lines (so a typo like "1-99999999" cannot build a huge set).
 */
export function lineSet(value: unknown, max = 10000): Set<number> {
  const set = new Set<number>();
  const add = (n: number) => {
    if (Number.isInteger(n) && n > 0 && set.size < max) set.add(n);
  };
  const parts = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : typeof value === 'number' ? [value] : [];
  for (const part of parts) {
    if (typeof part === 'number') add(part);
    else if (typeof part === 'string') {
      const m = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(part);
      if (!m) continue;
      const from = Number(m[1]);
      const to = m[2] ? Number(m[2]) : from;
      for (let n = Math.min(from, to); n <= Math.max(from, to) && set.size < max; n++) add(n);
    }
  }
  return set;
}

/** Code without the first and last empty lines and with the common indentation removed (for code written inside markup). */
export function dedentCode(code: string): string {
  const lines = code.replace(/\r\n?/g, '\n').split('\n');
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)![0].length));
  return Number.isFinite(indent) && indent > 0 ? lines.map((l) => l.slice(indent)).join('\n') : lines.join('\n');
}
