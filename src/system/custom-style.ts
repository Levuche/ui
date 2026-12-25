/*
 * Custom style (C19 of the reference page rebuild test, 6 Dec 2026): CSS a
 * creator writes for the whole site or for one section, for the last
 * details no setting covers, as an exact shadow, letter spacing or a hover.
 *
 *   <CreatorTheme theme={{ customCss: 'h2 { letter-spacing: -0.02em }' }}
 *     sectionCss={blocks.map((block) => block.props.customCss)}>
 *
 * It is never trusted as it was typed. It is read into rules here and
 * written out again, so only what this file understands reaches a page:
 *
 * - Scoped. Every selector is put under the site's or the section's own
 *   element (data-site-style or data-section-style, from a key made from the
 *   CSS itself), so it can't reach the editor, other sections or another
 *   page. `&`, `:scope`, and for the site `html`, `body` and `:root`, at the
 *   start of a selector mean that element itself. The editor's own buttons
 *   around a section are always left out.
 * - No scripts and nothing loaded. url(), image-set(), @import, @font-face,
 *   expression(), behavior and -moz-binding are refused, with any function
 *   not on the list below, so CSS can't fetch, track or run anything. Pictures
 *   go in the background settings; fonts are uploaded (typography.ts).
 * - Nothing that hides how it's read: a backslash outside quotes, a `<`, a
 *   control character or an unclosed comment refuses the whole style.
 * - It stays in its place. position: fixed is refused, and a section or site
 *   with a custom style is drawn isolated (tokens.css), so it can't cover the
 *   editor or the page around it. A section's style can't move, lift,
 *   transform or animate the section itself, or pull it over its
 *   neighbours with a negative margin (SECTION_SELF_REFUSED); what's inside
 *   keeps all of them. A section with a style is clipped to its box
 *   (tokens.css), with room for a badge across its edge, and the section
 *   can't undo that (clip-path, overflow other than hidden or clip).
 * - Words stay where they're read: `content:` holds at most
 *   MAX_CONTENT_TEXT characters, so text can't be added that the page's
 *   words, screen readers and moderation never see.
 * - Motion respects the visitor: every rule that animates or transitions
 *   is written inside @media (prefers-reduced-motion: no-preference).
 * - Small. At most MAX_SITE_CSS characters for the site and
 *   MAX_SECTION_CSS for a section.
 *
 * Supported: rules with selectors, declarations on their own (for the
 * section or site itself), !important, custom properties, @media,
 * @supports, @container and @keyframes (renamed per style, so they never
 * clash with Levuche's own). Nested rules are not.
 *
 * customStyleIssues says what's wrong in plain words, for an editor or an
 * agent to refuse before saving; scopedCustomStyle draws what is safe and
 * drops the rest. Plain functions only.
 */

/** The longest custom style for the whole site, in characters. */
export const MAX_SITE_CSS = 10000;
/**
 * The longest custom style for one section, in characters. 6,000 since
 * Levuche/app#728: a card styled in full (gradient, shadows, title, button
 * and badge rules) came close to the old 2,000. The whole page's style
 * (MAX_SITE_CSS) still caps what one page carries for shared rules.
 */
export const MAX_SECTION_CSS = 6000;

/**
 * What to say when a custom style is longer than its scope holds: how many
 * characters over, and, for a section, that shared rules fit in the page's
 * own style. The app's editor, its server and AI agents' tools all show it.
 */
export function customStyleTooLong(
  length: number,
  scope: CustomStyleScope
): string {
  const max = scope === 'site' ? MAX_SITE_CSS : MAX_SECTION_CSS;
  const count = (n: number) => n.toLocaleString('en');
  const over = `This custom style has ${count(length)} characters, ${count(length - max)} over the ${count(max)} ${scope === 'site' ? 'a page' : 'a section'} can hold.`;
  return scope === 'site'
    ? `${over} Move rules into the sections they style.`
    : `${over} Rules several sections share can go in the page's custom style (up to ${count(MAX_SITE_CSS)}).`;
}

/** Whose custom style it is: the whole site's, or one section's. */
export type CustomStyleScope = 'site' | 'section';

/** One thing wrong with a custom style: its line, and what to change. */
export type CustomStyleIssue = { line: number; message: string };

/** The attribute a scope's element carries, with the style's key as value. */
export const CUSTOM_STYLE_ATTRIBUTES = {
  site: 'data-site-style',
  section: 'data-section-style',
} as const satisfies Record<CustomStyleScope, string>;

/**
 * What every selector's subject leaves out: the editor's frame around a
 * section and its buttons (BlockFrame), and anything marked data-edit-ui.
 */
export const EDIT_UI_EXCLUDED =
  ':not([data-block-frame],[data-edit-ui],[data-edit-ui] *)';

const MAX_NESTING = 3;
const MAX_RULES = 400;

/** Functions a value may use: maths, colours, gradients, transforms, filters. */
const VALUE_FUNCTIONS = new Set([
  'calc',
  'min',
  'max',
  'clamp',
  'round',
  'mod',
  'rem',
  'abs',
  'sign',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'atan2',
  'pow',
  'sqrt',
  'hypot',
  'log',
  'exp',
  'var',
  'env',
  'counter',
  'counters',
  'rgb',
  'rgba',
  'hsl',
  'hsla',
  'hwb',
  'lab',
  'lch',
  'oklab',
  'oklch',
  'color',
  'color-mix',
  'light-dark',
  'linear-gradient',
  'radial-gradient',
  'conic-gradient',
  'repeating-linear-gradient',
  'repeating-radial-gradient',
  'repeating-conic-gradient',
  '-webkit-linear-gradient',
  '-webkit-radial-gradient',
  'translate',
  'translatex',
  'translatey',
  'translatez',
  'translate3d',
  'rotate',
  'rotatex',
  'rotatey',
  'rotatez',
  'rotate3d',
  'scale',
  'scalex',
  'scaley',
  'scalez',
  'scale3d',
  'skew',
  'skewx',
  'skewy',
  'matrix',
  'matrix3d',
  'perspective',
  'cubic-bezier',
  'steps',
  'linear',
  'blur',
  'brightness',
  'contrast',
  'drop-shadow',
  'grayscale',
  'hue-rotate',
  'invert',
  'opacity',
  'saturate',
  'sepia',
  'minmax',
  'repeat',
  'fit-content',
  'polygon',
  'circle',
  'ellipse',
  'inset',
  'rect',
  'xywh',
]);

/** Properties never allowed: old ways to run code from CSS. */
const REFUSED_PROPERTIES = new Set([
  'behavior',
  '-ms-behavior',
  '-moz-binding',
  '-webkit-binding',
]);

const PSEUDO_CLASSES = new Set([
  'hover',
  'active',
  'focus',
  'focus-visible',
  'focus-within',
  'visited',
  'link',
  'any-link',
  'target',
  'checked',
  'disabled',
  'enabled',
  'required',
  'optional',
  'valid',
  'invalid',
  'user-valid',
  'user-invalid',
  'read-only',
  'read-write',
  'placeholder-shown',
  'default',
  'indeterminate',
  'empty',
  'first-child',
  'last-child',
  'only-child',
  'first-of-type',
  'last-of-type',
  'only-of-type',
  'open',
  'autofill',
  'defined',
]);

/** Pseudo-elements, which also take one colon for the old four. */
const PSEUDO_ELEMENTS = new Set([
  'before',
  'after',
  'first-line',
  'first-letter',
  'marker',
  'placeholder',
  'selection',
  'file-selector-button',
]);
const OLD_PSEUDO_ELEMENTS = new Set([
  'before',
  'after',
  'first-line',
  'first-letter',
]);

const SELECTOR_LIST_FUNCTIONS = new Set(['not', 'is', 'where', 'has']);
const NTH_FUNCTIONS = new Set([
  'nth-child',
  'nth-last-child',
  'nth-of-type',
  'nth-last-of-type',
]);

/** Selectors that mean the page itself: only at the start of a site's selector. */
const PAGE_ITSELF = new Set(['html', 'body']);

/* ------------------------------------------------------------------------ */
/* Reading CSS into tokens                                                   */

type Token =
  | { t: 'ws'; at: number }
  | { t: 'ident'; v: string; at: number }
  | { t: 'function'; v: string; at: number }
  | { t: 'at'; v: string; at: number }
  | { t: 'hash'; v: string; at: number }
  | { t: 'string'; raw: string; at: number }
  | { t: 'number'; raw: string; at: number }
  | { t: 'delim'; v: string; at: number }
  | {
      t: ':' | ';' | ',' | '(' | ')' | '[' | ']' | '{' | '}';
      at: number;
    };

class Refused extends Error {
  constructor(
    readonly at: number,
    message: string
  ) {
    super(message);
  }
}

const isNameStart = (c: string) => /[a-zA-Z_]/.test(c) || c >= '\u0080';
const isName = (c: string) => /[a-zA-Z0-9_-]/.test(c) || c >= '\u0080';
const isDigit = (c: string) => c >= '0' && c <= '9';
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b\u000e-\u001f\u007f\u2028\u2029]/;

/** Whether an identifier starts at i. */
function startsIdent(css: string, i: number) {
  const a = css[i] ?? '';
  const b = css[i + 1] ?? '';
  if (a === '-') return b === '-' || isNameStart(b);
  return isNameStart(a);
}

/** Whether a number starts at i. */
function startsNumber(css: string, i: number) {
  const a = css[i] ?? '';
  const b = css[i + 1] ?? '';
  const c = css[i + 2] ?? '';
  if (a === '+' || a === '-') {
    return isDigit(b) || (b === '.' && isDigit(c));
  }
  if (a === '.') return isDigit(b);
  return isDigit(a);
}

function readName(css: string, i: number) {
  let end = i;
  while (end < css.length && isName(css[end]!)) end += 1;
  return css.slice(i, end);
}

/**
 * The tokens of a style, or Refused for anything that could hide what it
 * says: a backslash outside quotes, a control character, a `<` inside
 * quotes, an unclosed comment or string.
 */
function tokenize(css: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const push = (token: Token) => tokens.push(token);
  while (i < css.length) {
    const c = css[i]!;
    const at = i;
    if (CONTROL.test(c)) {
      throw new Refused(at, 'Remove the hidden control character.');
    }
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end < 0) throw new Refused(at, 'Close the comment with */.');
      i = end + 2;
      continue;
    }
    if (/\s/.test(c)) {
      while (i < css.length && /\s/.test(css[i]!)) i += 1;
      if (tokens[tokens.length - 1]?.t !== 'ws') push({ t: 'ws', at });
      continue;
    }
    if (c === '\\') {
      throw new Refused(at, 'Backslashes only work inside quotes.');
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      let text = '';
      for (;;) {
        const d = css[j];
        if (d === undefined || d === '\n' || d === '\r' || d === '\f') {
          throw new Refused(at, 'Close the quotes on the same line.');
        }
        if (d === c) break;
        if (d === '\\') {
          const next = css[j + 1];
          if (next === undefined) {
            throw new Refused(at, 'Close the quotes on the same line.');
          }
          const hex = /^[0-9a-fA-F]{1,6}/.exec(css.slice(j + 1, j + 7));
          if (hex) {
            const code = parseInt(hex[0], 16);
            text +=
              code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
            j += 1 + hex[0].length;
            if (css[j] === ' ') j += 1;
            continue;
          }
          if (next === '\n' || next === '\r' || next === '\f') {
            j += 2;
            continue;
          }
          text += next;
          j += 2;
          continue;
        }
        if (CONTROL.test(d)) {
          throw new Refused(j, 'Remove the hidden control character.');
        }
        text += d;
        j += 1;
      }
      const raw = css.slice(i, j + 1);
      if (raw.includes('<') || text.includes('<')) {
        throw new Refused(at, 'Quoted words can’t hold a <.');
      }
      if (/javascript:|vbscript:|data:/i.test(text.replace(/\s+/g, ''))) {
        throw new Refused(
          at,
          'Quoted words can’t hold a script or data address.'
        );
      }
      push({ t: 'string', raw, at });
      i = j + 1;
      continue;
    }
    if (startsNumber(css, i)) {
      const match = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(css.slice(i))!;
      let end = i + match[0].length;
      if (css[end] === '%') end += 1;
      else if (startsIdent(css, end)) end += readName(css, end).length;
      push({ t: 'number', raw: css.slice(i, end), at });
      i = end;
      continue;
    }
    if (startsIdent(css, i)) {
      const name = readName(css, i);
      i += name.length;
      if (css[i] === '(') {
        push({ t: 'function', v: name, at });
        i += 1;
      } else {
        push({ t: 'ident', v: name, at });
      }
      continue;
    }
    if (c === '@' && startsIdent(css, i + 1)) {
      const name = readName(css, i + 1);
      push({ t: 'at', v: name, at });
      i += 1 + name.length;
      continue;
    }
    if (c === '#' && isName(css[i + 1] ?? '')) {
      const name = readName(css, i + 1);
      push({ t: 'hash', v: name, at });
      i += 1 + name.length;
      continue;
    }
    if (':;,()[]{}'.includes(c)) {
      push({ t: c as ':', at });
      i += 1;
      continue;
    }
    push({ t: 'delim', v: c, at });
    i += 1;
  }
  return tokens;
}

/* ------------------------------------------------------------------------ */
/* Reading tokens into rules                                                 */

type Decl = { name: string; value: Token[]; important: boolean; at: number };
type Node =
  | { kind: 'decl'; decl: Decl }
  | { kind: 'rule'; prelude: Token[]; body: Token[]; at: number }
  | {
      kind: 'at';
      name: string;
      prelude: Token[];
      body: Token[] | null;
      at: number;
    };

const opens = (token: Token) =>
  token.t === '(' ||
  token.t === 'function' ||
  token.t === '[' ||
  token.t === '{';
const closes = (token: Token) =>
  token.t === ')' || token.t === ']' || token.t === '}';

/**
 * From `from`, the index of the first token of `stop` at depth 0 (or the
 * end), and whether brackets were left open or closed too often.
 */
function scan(tokens: Token[], from: number, stop: string[]) {
  let depth = 0;
  for (let i = from; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    if (depth === 0 && stop.includes(token.t)) return i;
    if (opens(token)) depth += 1;
    else if (closes(token)) {
      depth -= 1;
      if (depth < 0)
        throw new Refused(token.at, 'Remove the extra closing bracket.');
    }
  }
  if (depth !== 0) {
    throw new Refused(tokens[from]?.at ?? 0, 'Close every bracket you open.');
  }
  return tokens.length;
}

/** The index of the `}` that closes the `{` at `open`. */
function blockEnd(tokens: Token[], open: number) {
  let depth = 0;
  for (let i = open; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    if (opens(token)) depth += 1;
    else if (closes(token)) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  throw new Refused(tokens[open]!.at, 'Close the { with a }.');
}

function trim(tokens: Token[]) {
  let a = 0;
  let b = tokens.length;
  while (a < b && tokens[a]!.t === 'ws') a += 1;
  while (b > a && tokens[b - 1]!.t === 'ws') b -= 1;
  return tokens.slice(a, b);
}

function readDecl(tokens: Token[]): Decl {
  const list = trim(tokens);
  const first = list[0]!;
  if (first.t !== 'ident') {
    throw new Refused(
      first.at,
      'Start each line with a property name, as color:.'
    );
  }
  let i = 1;
  while (list[i]?.t === 'ws') i += 1;
  if (list[i]?.t !== ':') {
    throw new Refused(first.at, `Put a : after ${first.v}.`);
  }
  let value = trim(list.slice(i + 1));
  let important = false;
  const last = value[value.length - 1];
  if (last?.t === 'ident' && last.v.toLowerCase() === 'important') {
    const before = trim(value.slice(0, -1));
    const bang = before[before.length - 1];
    if (bang?.t === 'delim' && bang.v === '!') {
      important = true;
      value = trim(before.slice(0, -1));
    }
  }
  return { name: first.v, value, important, at: first.at };
}

/** The rules, declarations and at-rules in a list of tokens. */
function readNodes(tokens: Token[]): Node[] {
  const nodes: Node[] = [];
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i]!;
    if (token.t === 'ws' || token.t === ';') {
      i += 1;
      continue;
    }
    if (token.t === 'at') {
      const end = scan(tokens, i + 1, ['{', ';']);
      const prelude = trim(tokens.slice(i + 1, end));
      if (tokens[end]?.t === '{') {
        const close = blockEnd(tokens, end);
        nodes.push({
          kind: 'at',
          name: token.v.toLowerCase(),
          prelude,
          body: tokens.slice(end + 1, close),
          at: token.at,
        });
        i = close + 1;
      } else {
        nodes.push({
          kind: 'at',
          name: token.v.toLowerCase(),
          prelude,
          body: null,
          at: token.at,
        });
        i = end + 1;
      }
      continue;
    }
    if (token.t === '}') {
      throw new Refused(token.at, 'Remove the extra }.');
    }
    const end = scan(tokens, i, ['{', ';']);
    if (tokens[end]?.t === '{') {
      const close = blockEnd(tokens, end);
      nodes.push({
        kind: 'rule',
        prelude: trim(tokens.slice(i, end)),
        body: tokens.slice(end + 1, close),
        at: token.at,
      });
      i = close + 1;
    } else {
      nodes.push({ kind: 'decl', decl: readDecl(tokens.slice(i, end)) });
      i = end + 1;
    }
  }
  return nodes;
}

/* ------------------------------------------------------------------------ */
/* Checking and writing out                                                  */

type Context = {
  scope: CustomStyleScope;
  /** The scope's own selector, as [data-section-style="k1a2b3"]. */
  self: string;
  key: string;
  /** Keyframes declared in this style, by name, with their new names. */
  frames: Map<string, string>;
  issues: CustomStyleIssue[];
  lineOf: (at: number) => number;
  rules: number;
};

function issue(ctx: Context, at: number, message: string) {
  ctx.issues.push({ line: ctx.lineOf(at), message });
}

/** Tokens written back out, with one space wherever there was space. */
function write(tokens: Token[]): string {
  let out = '';
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    switch (token.t) {
      case 'ws':
        out += ' ';
        break;
      case 'ident':
        out += token.v;
        break;
      case 'delim':
        // A comment between `/` and `*` is gone once read: keep them apart,
        // so they never open or close a comment in what's written out.
        if (
          (token.v === '*' && out.endsWith('/')) ||
          (token.v === '/' && out.endsWith('*'))
        ) {
          out += ' ';
        }
        out += token.v;
        break;
      case 'function':
        out += `${token.v}(`;
        break;
      case 'at':
        out += `@${token.v}`;
        break;
      case 'hash':
        out += `#${token.v}`;
        break;
      case 'string':
        out += token.raw;
        break;
      case 'number':
        out += token.raw;
        break;
      default:
        out += token.t;
    }
  }
  return out;
}

/**
 * Checks a value: only listed functions, no braces, no at-words, and only
 * the delimiters arithmetic and shorthands use. `extra` lets a prelude use
 * a few more functions.
 */
function checkValue(
  ctx: Context,
  tokens: Token[],
  extra: ReadonlySet<string> = new Set(),
  allowColon = false
): boolean {
  for (const token of tokens) {
    switch (token.t) {
      case 'function': {
        const name = token.v.toLowerCase();
        if (!VALUE_FUNCTIONS.has(name) && !extra.has(name)) {
          issue(
            ctx,
            token.at,
            name === 'url' ||
              name === 'image-set' ||
              name === '-webkit-image-set'
              ? `${name}() isn’t allowed: custom style can’t load files. Use the background settings for pictures.`
              : `${name}() isn’t allowed in custom style.`
          );
          return false;
        }
        break;
      }
      case 'delim':
        if (!'/*+-,%'.includes(token.v)) {
          issue(ctx, token.at, `Remove the ${token.v}.`);
          return false;
        }
        break;
      case ':':
        if (!allowColon) {
          issue(
            ctx,
            token.at,
            'Remove the extra :, or end the line before it with ;.'
          );
          return false;
        }
        break;
      case 'at':
        issue(ctx, token.at, `Remove @${token.v} from the value.`);
        return false;
      case '{':
      case '}':
      case ';':
        issue(ctx, token.at, 'Remove the brace from the value.');
        return false;
      default:
        break;
    }
  }
  return true;
}

/**
 * What a section's style may not set on the section itself: anything that
 * moves it out of its place in the page or lifts it over the sections
 * around it, or animates it there. What's inside the section keeps them.
 */
const SECTION_SELF_REFUSED = new Set([
  'position',
  'inset',
  'inset-block',
  'inset-block-start',
  'inset-block-end',
  'inset-inline',
  'inset-inline-start',
  'inset-inline-end',
  'top',
  'right',
  'bottom',
  'left',
  'z-index',
  'transform',
  '-webkit-transform',
  'translate',
  'scale',
  'rotate',
  'offset',
  'offset-path',
  'animation',
  'animation-name',
  '-webkit-animation',
  '-webkit-animation-name',
  // tokens.css clips a section with its own style to its box: these would
  // undo that.
  'clip-path',
  '-webkit-clip-path',
  'overflow-clip-margin',
]);

/**
 * Overflow on the section itself: only values that still clip, so what's
 * inside stays in the section's box.
 */
const OVERFLOW = /^overflow(-(x|y|block|inline))?$/;
const CLIPPING = new Set(['hidden', 'clip']);

/** Margins that, negative, would pull the section over its neighbours. */
const MARGIN =
  /^margin(-(top|right|bottom|left|block|inline)(-(start|end))?)?$/;

/** The longest text `content:` may put on a page, in characters. */
export const MAX_CONTENT_TEXT = 3;

/** A quoted string's characters, each escape (\\2192) counted as one. */
const contentLength = (raw: string) =>
  [...raw.slice(1, -1).replace(/\\(?:[0-9a-fA-F]{1,6}\s?|[^])/g, '_')].length;

/** Properties that start motion, wrapped so reduced motion stops them. */
const MOTION_PROPERTIES = /^(-webkit-)?(animation|transition)(-|$)/;

const ANIMATION_PROPERTIES = new Set([
  'animation',
  'animation-name',
  '-webkit-animation',
  '-webkit-animation-name',
]);

/** One declaration written out, or null when it's refused (with an issue). */
function writeDecl(ctx: Context, decl: Decl, onSelf = false): string | null {
  const custom = decl.name.startsWith('--');
  const name = custom ? decl.name : decl.name.toLowerCase();
  if (!custom && !/^-?[a-z][a-z0-9-]*$/.test(name)) {
    issue(ctx, decl.at, `${decl.name} isn’t a property name.`);
    return null;
  }
  if (REFUSED_PROPERTIES.has(name)) {
    issue(ctx, decl.at, `${name} isn’t allowed: it can run code.`);
    return null;
  }
  if (!custom && decl.value.length === 0) {
    issue(ctx, decl.at, `Give ${name} a value.`);
    return null;
  }
  if (!checkValue(ctx, decl.value)) return null;
  if (
    name === 'position' &&
    decl.value.some(
      (token) => token.t === 'ident' && token.v.toLowerCase() === 'fixed'
    )
  ) {
    issue(
      ctx,
      decl.at,
      'position: fixed isn’t allowed: it would cover the rest of the page. Use absolute or sticky.'
    );
    return null;
  }
  if (onSelf && ctx.scope === 'section') {
    if (SECTION_SELF_REFUSED.has(name)) {
      issue(
        ctx,
        decl.at,
        `${name} isn’t allowed on the section itself: it would move it out of its place. Style what is inside it instead.`
      );
      return null;
    }
    if (
      OVERFLOW.test(name) &&
      decl.value.some(
        (token) => token.t !== 'ident' || !CLIPPING.has(token.v.toLowerCase())
      )
    ) {
      issue(
        ctx,
        decl.at,
        `${name} on the section itself can only be hidden or clip: what's inside it stays inside it.`
      );
      return null;
    }
    if (
      MARGIN.test(name) &&
      decl.value.some(
        (token) =>
          (token.t === 'number' && token.raw.startsWith('-')) ||
          (token.t === 'ident' && token.v.startsWith('-'))
      )
    ) {
      issue(
        ctx,
        decl.at,
        'A negative margin isn’t allowed on the section itself: it would pull it over the sections around it.'
      );
      return null;
    }
  }
  if (
    name === 'content' &&
    decl.value.some(
      (token) =>
        token.t === 'string' && contentLength(token.raw) > MAX_CONTENT_TEXT
    )
  ) {
    issue(
      ctx,
      decl.at,
      `content can hold at most ${MAX_CONTENT_TEXT} characters, as an arrow or a dot. Put words in the section’s own settings, where visitors and screen readers find them.`
    );
    return null;
  }
  const value = ANIMATION_PROPERTIES.has(name)
    ? decl.value.map((token) =>
        token.t === 'ident' && ctx.frames.has(token.v)
          ? { ...token, v: ctx.frames.get(token.v)! }
          : token
      )
    : decl.value;
  return `${name}:${write(value)}${decl.important ? ' !important' : ''}`;
}

/* Selectors ---------------------------------------------------------------- */

type Part =
  | { kind: 'compound'; text: string; self: boolean; pseudoElement: string }
  | { kind: 'combinator'; text: string };

/** Splits tokens at commas at depth 0. */
function splitCommas(tokens: Token[]): Token[][] {
  const lists: Token[][] = [];
  let depth = 0;
  let current: Token[] = [];
  for (const token of tokens) {
    if (opens(token)) depth += 1;
    else if (closes(token)) depth -= 1;
    if (depth === 0 && token.t === ',') {
      lists.push(trim(current));
      current = [];
    } else {
      current.push(token);
    }
  }
  lists.push(trim(current));
  return lists;
}

/** The tokens inside the brackets opened at `open`, and the index after. */
function inside(tokens: Token[], open: number): [Token[], number] {
  let depth = 0;
  for (let i = open; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    if (opens(token)) depth += 1;
    else if (closes(token)) {
      depth -= 1;
      if (depth === 0) return [tokens.slice(open + 1, i), i + 1];
    }
  }
  throw new Refused(tokens[open]!.at, 'Close every bracket you open.');
}

const COMBINATORS = new Set(['>', '+', '~']);

/**
 * Reads one selector into compounds and combinators, checking each simple
 * selector. `nested` is for the selectors inside :not(), :is(), :where()
 * and :has(), where & and the page itself can't appear. `relative` lets one
 * start with a combinator (:has(> img), or a rule's own > .child).
 */
function readSelector(
  ctx: Context,
  tokens: Token[],
  nested: boolean,
  relative: boolean
): Part[] {
  const parts: Part[] = [];
  let i = 0;
  let text = '';
  let self = false;
  let pseudoElement = '';
  let pendingSpace = false;
  const at = tokens[0]?.at ?? 0;
  const endCompound = () => {
    if (text || self || pseudoElement) {
      parts.push({ kind: 'compound', text, self, pseudoElement });
    }
    text = '';
    self = false;
    pseudoElement = '';
  };
  const combinator = (value: string) => {
    endCompound();
    const last = parts[parts.length - 1];
    if (last?.kind === 'combinator') {
      throw new Refused(at, 'Two combinators in a row: remove one.');
    }
    if (!last && !relative) {
      throw new Refused(
        at,
        `A selector can’t start with ${value.trim() || 'a space'}.`
      );
    }
    parts.push({ kind: 'combinator', text: value });
  };
  const simple = (value: string) => {
    if (pendingSpace) {
      pendingSpace = false;
      if (text || self || pseudoElement) combinator(' ');
    }
    if (pseudoElement) {
      throw new Refused(
        at,
        `Put ::${pseudoElement} at the very end of the selector.`
      );
    }
    text += value;
  };
  while (i < tokens.length) {
    const token = tokens[i]!;
    if (token.t === 'ws') {
      pendingSpace = true;
      i += 1;
      continue;
    }
    if (token.t === 'delim' && COMBINATORS.has(token.v)) {
      pendingSpace = false;
      combinator(` ${token.v} `);
      i += 1;
      continue;
    }
    if (token.t === 'delim' && token.v === '&') {
      if (nested)
        throw new Refused(
          token.at,
          '& can’t go inside :not(), :is(), :where() or :has().'
        );
      if (parts.length || text)
        throw new Refused(token.at, 'Put & only at the start of a selector.');
      self = true;
      i += 1;
      continue;
    }
    if (token.t === 'ident') {
      const name = token.v.toLowerCase();
      if (PAGE_ITSELF.has(name)) {
        if (
          ctx.scope === 'site' &&
          !nested &&
          !parts.length &&
          !text &&
          !self
        ) {
          self = true;
          i += 1;
          continue;
        }
        throw new Refused(
          token.at,
          ctx.scope === 'site'
            ? `${name} means the page itself: use it only at the start of a selector.`
            : `${name} means the whole page: a section’s style can’t reach it. Use & for the section itself.`
        );
      }
      simple(token.v);
      i += 1;
      continue;
    }
    if (token.t === 'delim' && token.v === '*') {
      simple('*');
      i += 1;
      continue;
    }
    if (token.t === 'delim' && token.v === '.') {
      const next = tokens[i + 1];
      if (next?.t !== 'ident')
        throw new Refused(token.at, 'Put a class name after the dot.');
      simple(`.${next.v}`);
      i += 2;
      continue;
    }
    if (token.t === 'hash') {
      if (!startsIdent(token.v, 0)) {
        throw new Refused(
          token.at,
          `#${token.v} isn’t an id a selector can use.`
        );
      }
      simple(`#${token.v}`);
      i += 1;
      continue;
    }
    if (token.t === '[') {
      const [args, next] = inside(tokens, i);
      simple(`[${attribute(args, token.at)}]`);
      i = next;
      continue;
    }
    if (token.t === ':') {
      const second = tokens[i + 1];
      if (second?.t === ':') {
        const name = tokens[i + 2];
        if (name?.t !== 'ident' || !PSEUDO_ELEMENTS.has(name.v.toLowerCase())) {
          throw new Refused(
            token.at,
            `::${name && 'v' in name ? name.v : ''} isn’t allowed in custom style.`
          );
        }
        simple('');
        pseudoElement = name.v.toLowerCase();
        i += 3;
        continue;
      }
      if (second?.t === 'ident') {
        const name = second.v.toLowerCase();
        if (name === 'root' || name === 'scope') {
          if (
            !nested &&
            !parts.length &&
            !text &&
            !self &&
            (name === 'scope' || ctx.scope === 'site')
          ) {
            self = true;
            i += 2;
            continue;
          }
          throw new Refused(
            second.at,
            name === 'root' && ctx.scope === 'section'
              ? ':root means the whole page: a section’s style can’t reach it. Use & for the section itself.'
              : `:${name} works only at the start of a selector.`
          );
        }
        if (OLD_PSEUDO_ELEMENTS.has(name)) {
          simple('');
          pseudoElement = name;
          i += 2;
          continue;
        }
        if (!PSEUDO_CLASSES.has(name)) {
          throw new Refused(
            second.at,
            `:${second.v} isn’t allowed in custom style.`
          );
        }
        simple(`:${name}`);
        i += 2;
        continue;
      }
      if (second?.t === 'function') {
        const name = second.v.toLowerCase();
        const [args, next] = inside(tokens, i + 1);
        simple(`:${name}(${pseudoFunction(ctx, name, args, second.at)})`);
        i = next;
        continue;
      }
      throw new Refused(token.at, 'Put a name after the :.');
    }
    throw new Refused(token.at, `${describe(token)} can’t go in a selector.`);
  }
  endCompound();
  const last = parts[parts.length - 1];
  if (!last) throw new Refused(at, 'Write a selector before the {.');
  if (last.kind === 'combinator') {
    throw new Refused(at, 'A selector can’t end with a combinator.');
  }
  // A pseudo-element ends the whole selector.
  for (const part of parts.slice(0, -1)) {
    if (part.kind === 'compound' && part.pseudoElement) {
      throw new Refused(
        at,
        `Put ::${part.pseudoElement} at the very end of the selector.`
      );
    }
  }
  return parts;
}

function describe(token: Token): string {
  switch (token.t) {
    case 'ident':
    case 'delim':
      return token.v;
    case 'function':
      return `${token.v}()`;
    case 'at':
      return `@${token.v}`;
    case 'hash':
      return `#${token.v}`;
    case 'string':
      return 'Quoted words';
    case 'number':
      return token.raw;
    case 'ws':
      return 'A space';
    default:
      return token.t;
  }
}

/** An attribute selector's inside, written back out. */
function attribute(args: Token[], at: number): string {
  const list = args.filter((token) => token.t !== 'ws');
  const name = list[0];
  if (name?.t !== 'ident')
    throw new Refused(at, 'Name the attribute inside [ ].');
  if (list.length === 1) return name.v;
  let i = 1;
  let op = '';
  const a = list[i];
  const b = list[i + 1];
  if (a?.t === 'delim' && a.v === '=') {
    op = '=';
    i += 1;
  } else if (
    a?.t === 'delim' &&
    '~|^$*'.includes(a.v) &&
    b?.t === 'delim' &&
    b.v === '='
  ) {
    op = `${a.v}=`;
    i += 2;
  } else {
    throw new Refused(at, `Use =, ~=, |=, ^=, $= or *= in [${name.v}].`);
  }
  const value = list[i];
  if (value?.t !== 'ident' && value?.t !== 'string') {
    throw new Refused(at, `Give [${name.v}] a value to match.`);
  }
  const written = value.t === 'string' ? value.raw : value.v;
  const flag = list[i + 1];
  if (flag) {
    if (
      flag.t !== 'ident' ||
      !['i', 's'].includes(flag.v.toLowerCase()) ||
      list.length > i + 2
    ) {
      throw new Refused(at, `Remove what follows the value in [${name.v}].`);
    }
    return `${name.v}${op}${written} ${flag.v.toLowerCase()}`;
  }
  return `${name.v}${op}${written}`;
}

/** A functional pseudo-class's inside, checked and written back out. */
function pseudoFunction(
  ctx: Context,
  name: string,
  args: Token[],
  at: number
): string {
  if (SELECTOR_LIST_FUNCTIONS.has(name)) {
    return splitCommas(args)
      .map((one) => joinParts(readSelector(ctx, one, true, name === 'has')))
      .join(',');
  }
  if (NTH_FUNCTIONS.has(name)) {
    const list = trim(args);
    const of = list.findIndex(
      (token) => token.t === 'ident' && token.v.toLowerCase() === 'of'
    );
    const formula = of < 0 ? list : trim(list.slice(0, of));
    for (const token of formula) {
      const fine =
        token.t === 'ws' ||
        token.t === 'number' ||
        (token.t === 'ident' &&
          /^(odd|even|-?n(-\d+)?|-?n-)$/i.test(token.v)) ||
        (token.t === 'delim' && (token.v === '+' || token.v === '-'));
      if (!fine)
        throw new Refused(
          token.at,
          `:${name}() takes a number pattern, as 2n+1.`
        );
    }
    if (formula.length === 0)
      throw new Refused(at, `:${name}() needs a number pattern.`);
    const rest =
      of < 0
        ? ''
        : ` of ${splitCommas(trim(list.slice(of + 1)))
            .map((one) => joinParts(readSelector(ctx, one, true, false)))
            .join(',')}`;
    return `${write(formula)}${rest}`;
  }
  if (name === 'lang') {
    for (const token of args) {
      if (!['ws', 'ident', 'string', ','].includes(token.t)) {
        throw new Refused(token.at, ':lang() takes language codes, as en.');
      }
    }
    return write(trim(args));
  }
  if (name === 'dir') {
    const list = trim(args);
    const only = list[0];
    if (
      list.length !== 1 ||
      only?.t !== 'ident' ||
      !['ltr', 'rtl'].includes(only.v.toLowerCase())
    ) {
      throw new Refused(at, ':dir() takes ltr or rtl.');
    }
    return only.v.toLowerCase();
  }
  throw new Refused(at, `:${name}() isn’t allowed in custom style.`);
}

/** Parts written back out as a selector, as they were (for nested lists). */
function joinParts(parts: Part[]): string {
  return parts
    .map((part) =>
      part.kind === 'combinator'
        ? part.text === ' '
          ? ' '
          : part.text
        : `${part.text}${part.pseudoElement ? `::${part.pseudoElement}` : ''}`
    )
    .join('');
}

/**
 * One selector put under its scope: `h2` becomes
 * `[data-section-style="k…"] h2:not(editor)`, `&:hover` becomes
 * `[data-section-style="k…"]:hover`. Refused when it could reach outside:
 * `& + p` or `& ~ p`.
 */
function scopeSelector(
  ctx: Context,
  tokens: Token[]
): { text: string; self: boolean } {
  const parts = readSelector(ctx, tokens, false, true);
  const first = parts[0]!;
  const startsSelf = first.kind === 'compound' && first.self;
  const second = parts[1];
  if (
    startsSelf &&
    second?.kind === 'combinator' &&
    second.text !== ' ' &&
    second.text.trim() !== '>'
  ) {
    throw new Refused(
      tokens[0]?.at ?? 0,
      `${second.text.trim()} after the ${ctx.scope === 'site' ? 'page' : 'section'} itself would reach outside it: style only what is inside.`
    );
  }
  if (first.kind === 'combinator' && first.text.trim() !== '>') {
    throw new Refused(
      tokens[0]?.at ?? 0,
      `Starting with ${first.text.trim()} would reach outside: style only what is inside.`
    );
  }
  // The subject: the last compound, which leaves out the editor's buttons.
  const subject = parts[parts.length - 1] as Extract<
    Part,
    { kind: 'compound' }
  >;
  const written = parts.map((part) => {
    if (part.kind === 'combinator') return part.text;
    const own = part.self ? `${ctx.self}${part.text}` : part.text;
    const guard = part === subject && !part.self ? EDIT_UI_EXCLUDED : '';
    return `${own}${guard}${part.pseudoElement ? `::${part.pseudoElement}` : ''}`;
  });
  // The section itself, as `&` or `&:hover`, not something inside it.
  const self = parts.length === 1 && startsSelf;
  if (startsSelf) return { text: written.join(''), self };
  if (first.kind === 'combinator')
    return { text: `${ctx.self}${written.join('')}`, self };
  return { text: `${ctx.self} ${written.join('')}`, self };
}

/* Rules -------------------------------------------------------------------- */

const MEDIA_DELIMS = new Set(['<', '>', '=', '/']);

/** A media or container query, checked and written back out. */
function writeQuery(
  ctx: Context,
  tokens: Token[],
  functions: ReadonlySet<string>
): string | null {
  let out = '';
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i]!;
    switch (token.t) {
      case 'ws':
        out += ' ';
        break;
      case 'ident':
        out += token.v;
        break;
      case 'number':
        out += token.raw;
        break;
      case ':':
      case ',':
      case '(':
      case ')':
        out += token.t;
        break;
      case 'function': {
        const name = token.v.toLowerCase();
        if (!functions.has(name)) {
          issue(ctx, token.at, `${name}() isn’t allowed here.`);
          return null;
        }
        const [args, next] = inside(tokens, i);
        if (!checkValue(ctx, args, new Set(), true)) return null;
        out += `${name}(${write(args)})`;
        i = next - 1;
        break;
      }
      case 'delim':
        if (!MEDIA_DELIMS.has(token.v)) {
          issue(ctx, token.at, `Remove the ${token.v}.`);
          return null;
        }
        if (token.v === '<' || token.v === '>') {
          const next = tokens[i + 1];
          if (next?.t === 'delim' && next.v === '=') {
            out += ` ${token.v}= `;
            i += 1;
          } else {
            // Always followed by a space, so it can never start a tag.
            out += ` ${token.v} `;
          }
        } else {
          out += token.v;
        }
        break;
      default:
        issue(ctx, token.at, `${describe(token)} can’t go in a query.`);
        return null;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

/** Declarations inside a rule's braces, written out; nested rules refused. */
function writeDecls(ctx: Context, body: Token[], onSelf = false): string[] {
  const out: string[] = [];
  for (const node of readNodes(body)) {
    if (node.kind !== 'decl') {
      issue(
        ctx,
        node.at,
        'Nested rules aren’t supported: write each rule on its own, with the full selector.'
      );
      continue;
    }
    const written = writeDecl(ctx, node.decl, onSelf);
    if (written !== null) out.push(written);
  }
  return out;
}

/**
 * A rule written out, inside `@media (prefers-reduced-motion:
 * no-preference)` when it starts any motion: creator CSS comes after
 * Levuche's own and would otherwise beat the reduced-motion switch, and it
 * has no pause button (WCAG 2.2.2).
 */
function ruleText(selector: string, decls: string[]): string {
  const rule = `${selector}{${decls.join(';')}}`;
  return decls.some((decl) => MOTION_PROPERTIES.test(decl.split(':')[0]!))
    ? `@media (prefers-reduced-motion: no-preference){${rule}}`
    : rule;
}

function countRule(ctx: Context, at: number) {
  ctx.rules += 1;
  if (ctx.rules > MAX_RULES) {
    throw new Refused(at, `Use at most ${MAX_RULES} rules.`);
  }
}

/** Nodes written out under the scope, dropping (and reporting) what's refused. */
function writeNodes(ctx: Context, nodes: Node[], depth: number): string {
  const out: string[] = [];
  const loose: string[] = [];
  for (const node of nodes) {
    try {
      if (node.kind === 'decl') {
        const written = writeDecl(ctx, node.decl, true);
        if (written !== null) loose.push(written);
        continue;
      }
      if (node.kind === 'rule') {
        countRule(ctx, node.at);
        const selectors = splitCommas(node.prelude).map((one) => {
          if (one.length === 0)
            throw new Refused(
              node.at,
              'Remove the empty selector between commas.'
            );
          return scopeSelector(ctx, one);
        });
        const decls = writeDecls(
          ctx,
          node.body,
          selectors.some((one) => one.self)
        );
        if (decls.length)
          out.push(ruleText(selectors.map((one) => one.text).join(','), decls));
        continue;
      }
      const written = writeAtRule(ctx, node, depth);
      if (written) out.push(written);
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      issue(ctx, error.at, error.message);
    }
  }
  if (loose.length) out.unshift(ruleText(ctx.self, loose));
  return out.join('\n');
}

const SUPPORTS_FUNCTIONS = new Set<string>();
const CONTAINER_FUNCTIONS = new Set(['style']);

function writeAtRule(
  ctx: Context,
  node: Extract<Node, { kind: 'at' }>,
  depth: number
): string | null {
  const name = node.name;
  if (name === 'keyframes' || name === '-webkit-keyframes') {
    const [title, ...more] = node.prelude.filter((token) => token.t !== 'ws');
    if (title?.t !== 'ident' || more.length || !node.body) {
      throw new Refused(
        node.at,
        `Give @${name} one name, as @keyframes glow { … }.`
      );
    }
    countRule(ctx, node.at);
    const frames: string[] = [];
    for (const frame of readNodes(node.body)) {
      if (frame.kind !== 'rule') {
        throw new Refused(
          frame.kind === 'decl' ? frame.decl.at : frame.at,
          'Inside @keyframes, write steps as from { … }, 50% { … } and to { … }.'
        );
      }
      const steps = splitCommas(frame.prelude).map((step) => {
        const only = step[0];
        if (
          step.length !== 1 ||
          !only ||
          !(
            (only.t === 'ident' &&
              ['from', 'to'].includes(only.v.toLowerCase())) ||
            (only.t === 'number' && /^\d+(\.\d+)?%$/.test(only.raw))
          )
        ) {
          throw new Refused(
            frame.at,
            'A keyframe step is from, to or a percentage.'
          );
        }
        return only.t === 'ident' ? only.v.toLowerCase() : only.raw;
      });
      frames.push(
        `${steps.join(',')}{${writeDecls(ctx, frame.body).join(';')}}`
      );
    }
    return `@${name} ${ctx.frames.get(title.v)}{${frames.join('')}}`;
  }
  if (name === 'media' || name === 'supports' || name === 'container') {
    if (!node.body)
      throw new Refused(node.at, `@${name} needs { … } with rules.`);
    if (depth >= MAX_NESTING) {
      throw new Refused(node.at, `Put @${name} at most ${MAX_NESTING} deep.`);
    }
    let prelude: string | null;
    if (name === 'supports') {
      prelude = checkValue(ctx, node.prelude, SUPPORTS_FUNCTIONS, true)
        ? write(node.prelude)
        : null;
    } else {
      prelude = writeQuery(
        ctx,
        node.prelude,
        name === 'container' ? CONTAINER_FUNCTIONS : new Set()
      );
    }
    if (prelude === null) return null;
    if (name !== 'container' && prelude === '') {
      throw new Refused(node.at, `Say when @${name} applies.`);
    }
    const inner = writeNodes(ctx, readNodes(node.body), depth + 1);
    return inner ? `@${name} ${prelude}{${inner}}` : null;
  }
  throw new Refused(
    node.at,
    name === 'import' || name === 'font-face'
      ? `@${name} isn’t allowed: custom style can’t load files. Upload fonts in the font settings.`
      : `@${name} isn’t allowed in custom style.`
  );
}

/** Every @keyframes name declared anywhere in the style. */
function keyframeNames(nodes: Node[], into: Set<string>) {
  for (const node of nodes) {
    if (node.kind !== 'at' || !node.body) continue;
    if (node.name === 'keyframes' || node.name === '-webkit-keyframes') {
      const title = node.prelude.find((token) => token.t !== 'ws');
      if (title?.t === 'ident') into.add(title.v);
    } else if (['media', 'supports', 'container'].includes(node.name)) {
      try {
        keyframeNames(readNodes(node.body), into);
      } catch {
        // Reported when the rule itself is written.
      }
    }
  }
  return into;
}

/* ------------------------------------------------------------------------ */
/* Public functions                                                          */

/**
 * A short key for a style, made from its text (FNV-1a), as "k1x2y3z": the
 * value of its scope's attribute. The same CSS always gets the same key, so
 * two sections with the same style share its rules, which are the same.
 */
export function customStyleKey(css: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < css.length; i += 1) {
    hash ^= css.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `k${hash.toString(36)}`;
}

/** The text a style is read from: trimmed, or '' for anything not text. */
function styleText(css: unknown): string {
  return typeof css === 'string' ? css.trim() : '';
}

/**
 * A custom style checked and put under its scope: `css` to draw (empty when
 * nothing in it is safe), its `key`, and the `issues` found, each with its
 * line and what to change. Whatever is refused is left out of `css`; a
 * style with a hidden character, a backslash outside quotes, a `<` in
 * quotes, an unclosed comment or too many characters is left out whole.
 */
export function scopedCustomStyle(
  css: unknown,
  scope: CustomStyleScope
): { css: string; key: string; issues: CustomStyleIssue[] } {
  const text = styleText(css);
  const key = customStyleKey(text);
  const lineOf = (at: number) => text.slice(0, at).split('\n').length;
  const ctx: Context = {
    scope,
    self: `[${CUSTOM_STYLE_ATTRIBUTES[scope]}="${key}"]`,
    key,
    frames: new Map(),
    issues: [],
    lineOf,
    rules: 0,
  };
  if (!text) return { css: '', key, issues: [] };
  const max = scope === 'site' ? MAX_SITE_CSS : MAX_SECTION_CSS;
  if (text.length > max) {
    return {
      css: '',
      key,
      issues: [
        {
          line: 1,
          message: customStyleTooLong(text.length, scope),
        },
      ],
    };
  }
  let out = '';
  try {
    const nodes = readNodes(tokenize(text));
    for (const name of keyframeNames(nodes, new Set())) {
      ctx.frames.set(name, `${key}-${name}`);
    }
    out = writeNodes(ctx, nodes, 0);
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    return {
      css: '',
      key,
      issues: [{ line: lineOf(error.at), message: error.message }],
    };
  }
  // Belt and braces: what's written out can never close the <style> it's
  // in, open or close a comment, or start any other markup: no `</`, no
  // `<!` and no `-->` or `--!>`. The only `<` kept is a range query's.
  if (out.includes('</') || out.includes('<!') || /--!?>/.test(out)) {
    return {
      css: '',
      key,
      issues: [{ line: 1, message: 'Remove the < from your custom style.' }],
    };
  }
  return { css: out, key, issues: ctx.issues };
}

/**
 * What's wrong with a custom style, in plain words, with the line of each:
 * empty when it's all drawn as written. An editor shows these beside the
 * field, and the app and agents refuse to save a style that has any.
 */
export function customStyleIssues(
  css: unknown,
  scope: CustomStyleScope = 'section'
): CustomStyleIssue[] {
  if (css !== undefined && css !== null && typeof css !== 'string') {
    return [{ line: 1, message: 'Custom style has to be text.' }];
  }
  return scopedCustomStyle(css, scope).issues;
}

/** Values that take an outline away. */
const NO_OUTLINE = new Set([
  'none',
  'hidden',
  'transparent',
  'initial',
  'unset',
]);
/** Properties that can take a focus outline's place, as a ring or a border. */
const FOCUS_MARKS = new Set([
  'box-shadow',
  'border',
  'border-color',
  'background',
  'background-color',
  'text-decoration',
]);

const isNoOutline = ({ name, value }: Decl) => {
  if (!/^outline(-style|-width|-color)?$/.test(name.toLowerCase()))
    return false;
  return value.some(
    (token) =>
      (token.t === 'ident' && NO_OUTLINE.has(token.v.toLowerCase())) ||
      (name.toLowerCase() !== 'outline-color' &&
        token.t === 'number' &&
        Number.parseFloat(token.raw) === 0)
  );
};

/**
 * What a custom style does that's allowed but makes the page harder to use,
 * with the line of each. For now one thing: hiding the outline that shows
 * people on a keyboard where they are (`outline: none`), with nothing in its
 * place (WCAG 2.4.7, app#734). Reminders beside the field, never a reason to
 * refuse the style: customStyleIssues says what isn't drawn.
 */
export function customStyleWarnings(css: unknown): CustomStyleIssue[] {
  const text = styleText(css);
  if (!text) return [];
  const hidden: number[] = [];
  let shown = false;
  const walk = (nodes: Node[]) => {
    for (const node of nodes) {
      if (node.kind === 'at') {
        if (node.body && ['media', 'supports', 'container'].includes(node.name))
          walk(readNodes(node.body));
        continue;
      }
      if (node.kind !== 'rule') continue;
      const decls = readNodes(node.body).flatMap((each) =>
        each.kind === 'decl' ? [each.decl] : []
      );
      const none = decls.filter(isNoOutline);
      const selectors = splitCommas(node.prelude).map((tokens) => {
        const names = tokens.flatMap((token) =>
          token.t === 'ident' || token.t === 'function'
            ? [token.v.toLowerCase()]
            : []
        );
        // `:focus:not(:focus-visible)` is only a click, which needs none.
        const clickOnly =
          names.includes('not') &&
          names.lastIndexOf('focus-visible') > names.indexOf('not');
        return { clickOnly, focus: names.some((name) => /^focus/.test(name)) };
      });
      const marked = decls.some(
        (decl) =>
          (/^outline/.test(decl.name.toLowerCase()) ||
            FOCUS_MARKS.has(decl.name.toLowerCase())) &&
          !isNoOutline(decl) &&
          !decl.value.some(
            (token) => token.t === 'ident' && token.v.toLowerCase() === 'none'
          ) &&
          !/^outline-offset$/.test(decl.name.toLowerCase())
      );
      if (marked && selectors.some((each) => each.focus && !each.clickOnly)) {
        shown = true;
      }
      if (none.length && selectors.some((each) => !each.clickOnly)) {
        hidden.push(none[0]!.at);
      }
    }
  };
  try {
    walk(readNodes(tokenize(text)));
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    return []; // customStyleIssues says why it can't be read.
  }
  if (shown) return [];
  return hidden.map((at) => ({
    line: text.slice(0, at).split('\n').length,
    message:
      'This hides the outline that shows people using a keyboard where they are. Remove it, or add a :focus-visible rule with an outline of your own.',
  }));
}

/**
 * The attribute that puts an element under a custom style's rules, as
 * { 'data-section-style': 'k1x2y3z' }, or nothing when the style draws
 * nothing, so an element without one writes nothing new.
 */
export function customStyleAttributes(
  css: unknown,
  scope: CustomStyleScope
): Record<string, string> {
  const scoped = scopedCustomStyle(css, scope);
  return scoped.css ? { [CUSTOM_STYLE_ATTRIBUTES[scope]]: scoped.key } : {};
}

/**
 * One stylesheet for a page: the site's custom style, then each section's
 * (the same style once), so a section's rule wins over the site's at the
 * same specificity. Empty when there is none.
 */
export function customStyleSheet(
  site: unknown,
  sections: readonly unknown[] = []
): string {
  const parts: string[] = [];
  const siteCss = scopedCustomStyle(site, 'site').css;
  if (siteCss) parts.push(siteCss);
  const seen = new Set<string>();
  for (const section of sections) {
    const scoped = scopedCustomStyle(section, 'section');
    if (scoped.css && !seen.has(scoped.key)) {
      seen.add(scoped.key);
      parts.push(scoped.css);
    }
  }
  return parts.join('\n');
}
