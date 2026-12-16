/*
 * A creator's own icon (ui#325): an SVG they upload for a link row or a
 * card button, beside the built-in set (site-icons.ts).
 *
 * An uploaded SVG can hold anything a web page can: scripts, links to other
 * sites, pictures, fonts. So it is never drawn as uploaded. cleanOwnIcon
 * reads it, refuses one with a script or a link to elsewhere, and writes a
 * new SVG from scratch holding only plain shapes (path, circle, ellipse,
 * rect, line, polyline, polygon) with numbers, path letters and transforms,
 * every colour turned into `currentColor`. That is what a page keeps
 * (`iconSvg` on a row or a button), and what OwnIcon draws, after reading it
 * again the same way, so a page saved with anything else draws nothing.
 *
 * It runs with no DOM (in the app's Worker as well as the editor), so it
 * reads the file with its own small reader, not DOMParser.
 */

/** The most characters a page keeps for one cleaned icon. */
export const OWN_ICON_MAX = 8000;

/** The most characters of an uploaded file cleanOwnIcon reads. */
export const OWN_ICON_UPLOAD_MAX = 200_000;

/** The most shapes an icon may have once cleaned. */
export const OWN_ICON_MAX_SHAPES = 64;

/** The most elements an uploaded file may have, drawn or not. */
const MAX_ELEMENTS = 2000;

/** How deep elements may sit inside each other. */
const MAX_DEPTH = 32;

/**
 * Why an uploaded SVG can't be used:
 *
 * - not-svg: not an SVG file, or one that can't be read
 * - too-big: the file is longer than OWN_ICON_UPLOAD_MAX characters
 * - unsafe: it has a script, an event handler, a document type or a link
 *   to something elsewhere (another site, another file)
 * - unsupported: it has text, a picture, a reference to another part
 *   (`use`), an SVG inside the SVG or a measurement in units other than px
 * - no-size: it has neither a viewBox nor a width and height
 * - no-shapes: nothing in it would be drawn
 * - too-detailed: more than OWN_ICON_MAX_SHAPES shapes, or longer than
 *   OWN_ICON_MAX characters once cleaned
 */
export const OWN_ICON_PROBLEMS = [
  'not-svg',
  'too-big',
  'unsafe',
  'unsupported',
  'no-size',
  'no-shapes',
  'too-detailed',
] as const;
export type OwnIconProblem = (typeof OWN_ICON_PROBLEMS)[number];

/** What to tell a creator for each problem, for the editor. */
export const OWN_ICON_PROBLEM_WORDS: Record<OwnIconProblem, string> = {
  'not-svg':
    'This isn’t an SVG file we can read. Save it as SVG and try again.',
  'too-big': 'This file is too big for an icon. Simplify it and save it again.',
  unsafe:
    'This file has a script or loads something from elsewhere, so it can’t be used.',
  unsupported:
    'This file has text, a picture or parts that point to other parts. Turn text into outlines, flatten the drawing and save it again.',
  'no-size':
    'This SVG has no size. Give it a viewBox, or a width and height, and save it again.',
  'no-shapes': 'This file has nothing to draw.',
  'too-detailed': 'This icon is too detailed. Simplify it and save it again.',
};

/** One shape of a cleaned icon, with its attributes as SVG writes them. */
export type OwnIconShape = {
  tag: (typeof SHAPES)[number];
  attrs: Readonly<Record<string, string>>;
};

/** A cleaned icon, ready to draw. */
export type OwnIconDrawing = {
  /** The viewBox, as "0 0 24 24". */
  viewBox: string;
  shapes: readonly OwnIconShape[];
};

export type OwnIconResult =
  | { svg: string; drawing: OwnIconDrawing; problem?: undefined }
  | { svg?: undefined; drawing?: undefined; problem: OwnIconProblem };

const SHAPES = [
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
] as const;
type ShapeTag = (typeof SHAPES)[number];

/** Elements that group shapes and are drawn through. */
const GROUPS = new Set(['g', 'a', 'switch']);

/** Elements that are never drawn: skipped with all inside them. */
const SKIPPED = new Set([
  'title',
  'desc',
  'metadata',
  'defs',
  'style',
  'clippath',
  'mask',
  'lineargradient',
  'radialgradient',
  'pattern',
  'filter',
  'symbol',
  'marker',
  'animate',
  'animatetransform',
  'animatemotion',
  'set',
]);

/** Elements that would need a page to run code or open another document. */
const UNSAFE = new Set([
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'handler',
  'listener',
]);

/** Elements a plain shape can't stand for. */
const UNSUPPORTED = new Set([
  'text',
  'tspan',
  'textpath',
  'image',
  'use',
  'svg',
]);

type Element = {
  name: string;
  attrs: Record<string, string>;
  children: Element[];
  text: string;
};

class Refused {
  constructor(readonly problem: OwnIconProblem) {}
}

const refuse = (problem: OwnIconProblem): never => {
  throw new Refused(problem);
};

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

/** An attribute's value with XML's character references turned into characters. */
function decode(value: string): string {
  return value.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (whole, ref: string) => {
      if (ref[0] === '#') {
        const code =
          ref[1] === 'x' || ref[1] === 'X'
            ? parseInt(ref.slice(2), 16)
            : parseInt(ref.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : '';
      }
      return ENTITIES[ref.toLowerCase()] ?? whole;
    }
  );
}

/** One attribute, as name="value" or name='value', read where it starts. */
const ATTRIBUTE = /([^\s=/>"']+)\s*=\s*("([^"]*)"|'([^']*)')/y;

/**
 * Reads the file into elements: tags, attributes and text. Comments, the XML
 * declaration and CDATA are passed over; a document type (which can declare
 * entities) is refused.
 */
function read(text: string): Element {
  const root: Element = { name: '#root', attrs: {}, children: [], text: '' };
  const open: Element[] = [root];
  let count = 0;
  let i = 0;
  const n = text.length;
  while (i < n) {
    const lt = text.indexOf('<', i);
    const top = open[open.length - 1]!;
    if (lt === -1) {
      top.text += text.slice(i);
      break;
    }
    top.text += text.slice(i, lt);
    if (text.startsWith('<!--', lt)) {
      const end = text.indexOf('-->', lt + 4);
      if (end === -1) refuse('not-svg');
      i = end + 3;
      continue;
    }
    if (text.startsWith('<![CDATA[', lt)) {
      const end = text.indexOf(']]>', lt + 9);
      if (end === -1) refuse('not-svg');
      top.text += text.slice(lt + 9, end);
      i = end + 3;
      continue;
    }
    if (text.startsWith('<!', lt)) refuse('unsafe');
    if (text.startsWith('<?', lt)) {
      const end = text.indexOf('?>', lt + 2);
      if (end === -1) refuse('not-svg');
      // A style sheet from elsewhere.
      if (/^<\?xml-stylesheet/i.test(text.slice(lt, lt + 16))) refuse('unsafe');
      i = end + 2;
      continue;
    }
    if (text[lt + 1] === '/') {
      const close = /^<\/([^\s>]+)\s*>/.exec(text.slice(lt, lt + 200));
      if (!close || open.length < 2 || top.name !== close[1]) refuse('not-svg');
      open.pop();
      i = lt + close![0].length;
      continue;
    }
    const name = /^<([A-Za-z_][\w:.-]*)/.exec(text.slice(lt, lt + 200));
    if (!name) refuse('not-svg');
    if (++count > MAX_ELEMENTS) refuse('too-detailed');
    const element: Element = {
      name: name![1]!,
      attrs: {},
      children: [],
      text: '',
    };
    let at = lt + name![0].length;
    let closed = false;
    for (;;) {
      while (at < n && /\s/.test(text[at]!)) at++;
      if (at >= n) refuse('not-svg');
      if (text[at] === '>') {
        at++;
        break;
      }
      if (text.startsWith('/>', at)) {
        at += 2;
        closed = true;
        break;
      }
      ATTRIBUTE.lastIndex = at;
      const attr = ATTRIBUTE.exec(text);
      if (!attr) refuse('not-svg');
      const key = attr![1]!;
      if (key in element.attrs) refuse('not-svg');
      element.attrs[key] = decode(attr![3] ?? attr![4] ?? '');
      at += attr![0].length;
    }
    if (open.length === 1 && root.children.length) refuse('not-svg');
    top.children.push(element);
    if (!closed) {
      if (open.length > MAX_DEPTH) refuse('too-detailed');
      open.push(element);
    }
    i = at;
  }
  if (open.length !== 1) refuse('not-svg');
  if (root.text.trim()) refuse('not-svg');
  const [svg] = root.children;
  if (!svg || localName(svg.name) !== 'svg' || otherPrefix(svg.name)) {
    refuse('not-svg');
  }
  return svg!;
}

/** The element's name without its prefix, in lower case, as "path". */
const localName = (name: string) =>
  name.slice(name.indexOf(':') + 1).toLowerCase();

/** Whether the element is from another vocabulary, as `sodipodi:namedview`. */
const otherPrefix = (name: string) => {
  const colon = name.indexOf(':');
  return colon !== -1 && name.slice(0, colon).toLowerCase() !== 'svg';
};

/** A link to anything other than a part of this same file. */
const ELSEWHERE = /url\(\s*['"]?\s*(?!#)|@import|javascript:/i;

/**
 * Refuses a file with a script, an event handler or a link to elsewhere,
 * anywhere in it, drawn or not.
 */
function checkSafe(element: Element): void {
  if (UNSAFE.has(localName(element.name))) refuse('unsafe');
  if (ELSEWHERE.test(element.text)) refuse('unsafe');
  for (const [key, value] of Object.entries(element.attrs)) {
    const name = key.toLowerCase();
    if (name.startsWith('on')) refuse('unsafe');
    if (
      (name === 'href' || name.endsWith(':href')) &&
      !value.trim().startsWith('#')
    ) {
      refuse('unsafe');
    }
    if (ELSEWHERE.test(value)) refuse('unsafe');
  }
  element.children.forEach(checkSafe);
}

/** A number, or a length in px; anything else is null. */
function readNumber(value: string | undefined): number | null {
  if (value === undefined) return null;
  const match = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(px)?\s*$/i.exec(
    value
  );
  if (!match) return null;
  const number = Number(match[1]);
  return Number.isFinite(number) ? number : null;
}

/** A number written short and plain, as "12.5". */
const write = (n: number) => String(Math.round(n * 10000) / 10000);

/** The paint settings that pass from a group to what's inside it. */
type Paint = {
  fill: boolean;
  stroke: boolean;
  strokeWidth: number;
  linecap?: string;
  linejoin?: string;
  fillRule?: string;
  transform: string;
};

/** An element's presentation settings, from its attributes and its `style`. */
function presentation(element: Element): Record<string, string> {
  const own: Record<string, string> = {};
  for (const [key, value] of Object.entries(element.attrs)) {
    own[key.toLowerCase()] = value.trim();
  }
  const style = element.attrs.style;
  if (style) {
    for (const declaration of style.split(';')) {
      const colon = declaration.indexOf(':');
      if (colon === -1) continue;
      const key = declaration.slice(0, colon).trim().toLowerCase();
      const value = declaration
        .slice(colon + 1)
        .replace(/!important/i, '')
        .trim();
      if (key) own[key] = value;
    }
  }
  return own;
}

const isOff = (value: string) => value === 'none' || value === 'transparent';

const TRANSFORM_ARGS: Record<string, readonly number[]> = {
  matrix: [6],
  translate: [1, 2],
  scale: [1, 2],
  rotate: [1, 3],
  skewx: [1],
  skewy: [1],
};
const TRANSFORM_NAMES: Record<string, string> = {
  matrix: 'matrix',
  translate: 'translate',
  scale: 'scale',
  rotate: 'rotate',
  skewx: 'skewX',
  skewy: 'skewY',
};

/** A transform written plain, as "translate(2 3) scale(2)", or refused. */
function readTransform(value: string): string {
  const parts: string[] = [];
  const pattern = /\s*([a-zA-Z]+)\s*\(([^()]*)\)\s*,?/y;
  let at = 0;
  const text = value.trim();
  while (at < text.length) {
    pattern.lastIndex = at;
    const match = pattern.exec(text);
    if (!match) refuse('unsupported');
    const name = match![1]!.toLowerCase();
    const counts = TRANSFORM_ARGS[name];
    const args = match![2]!
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(readNumber);
    if (
      !counts ||
      !counts.includes(args.length) ||
      args.some((a) => a === null)
    ) {
      refuse('unsupported');
    }
    parts.push(
      `${TRANSFORM_NAMES[name]}(${(args as number[]).map(write).join(' ')})`
    );
    at = pattern.lastIndex;
  }
  return parts.join(' ');
}

/** The paint an element draws with, from its parent's and its own. */
function paintOf(element: Element, parent: Paint): Paint | null {
  const own = presentation(element);
  if (own.display === 'none' || own.visibility === 'hidden') return null;
  if (readNumber(own.opacity) === 0) return null;
  const paint = { ...parent };
  if (own.fill !== undefined && own.fill !== 'inherit')
    paint.fill = !isOff(own.fill);
  if (readNumber(own['fill-opacity']) === 0) paint.fill = false;
  if (own.stroke !== undefined && own.stroke !== 'inherit') {
    paint.stroke = !isOff(own.stroke);
  }
  if (readNumber(own['stroke-opacity']) === 0) paint.stroke = false;
  const width = readNumber(own['stroke-width']);
  if (width !== null && width >= 0) paint.strokeWidth = width;
  if (['butt', 'round', 'square'].includes(own['stroke-linecap'] ?? '')) {
    paint.linecap = own['stroke-linecap'];
  }
  if (['miter', 'round', 'bevel'].includes(own['stroke-linejoin'] ?? '')) {
    paint.linejoin = own['stroke-linejoin'];
  }
  if (['nonzero', 'evenodd'].includes(own['fill-rule'] ?? '')) {
    paint.fillRule = own['fill-rule'];
  }
  if (own.transform) {
    const transform = readTransform(own.transform);
    paint.transform = [parent.transform, transform].filter(Boolean).join(' ');
  }
  return paint;
}

/** Path letters and numbers only. */
const PATH_DATA = /^\s*[Mm][MmZzLlHhVvCcSsQqTtAa\d\s,.+\-eE]*$/;
const POINTS = /^[\d\s,.+\-eE]+$/;

/** A shape's own attributes, checked and written plain, or null to leave it out. */
function geometry(
  tag: ShapeTag,
  attrs: Record<string, string>
): Record<string, string> | null {
  const numbers = (names: string[], positive: string[] = []) => {
    const out: Record<string, string> = {};
    for (const name of names) {
      const raw = attrs[name];
      if (raw === undefined || raw.trim() === '') {
        if (positive.includes(name)) return null;
        continue;
      }
      const number = readNumber(raw);
      if (number === null) refuse('unsupported');
      if (positive.includes(name) && number! <= 0) return null;
      out[name] = write(number!);
    }
    return out;
  };
  switch (tag) {
    case 'path': {
      const d = attrs.d ?? '';
      if (!d.trim()) return null;
      if (!PATH_DATA.test(d)) refuse('unsupported');
      return { d: d.trim().replace(/\s+/g, ' ') };
    }
    case 'circle':
      return numbers(['cx', 'cy', 'r'], ['r']);
    case 'ellipse':
      return numbers(['cx', 'cy', 'rx', 'ry'], ['rx', 'ry']);
    case 'rect':
      return numbers(
        ['x', 'y', 'width', 'height', 'rx', 'ry'],
        ['width', 'height']
      );
    case 'line':
      return numbers(['x1', 'y1', 'x2', 'y2']);
    case 'polyline':
    case 'polygon': {
      const points = attrs.points ?? '';
      if (!points.trim()) return null;
      if (!POINTS.test(points)) refuse('unsupported');
      return { points: points.trim().replace(/\s+/g, ' ') };
    }
  }
}

/** Collects the shapes that would be drawn, with their paint. */
function collect(
  element: Element,
  parent: Paint,
  shapes: OwnIconShape[]
): void {
  for (const child of element.children) {
    if (otherPrefix(child.name)) continue;
    const name = localName(child.name);
    if (SKIPPED.has(name)) continue;
    if (UNSUPPORTED.has(name)) refuse('unsupported');
    const paint = paintOf(child, parent);
    if (!paint) continue;
    if (GROUPS.has(name)) {
      collect(child, paint, shapes);
      continue;
    }
    if (!(SHAPES as readonly string[]).includes(name)) continue;
    const tag = name as ShapeTag;
    const stroke = paint.stroke && paint.strokeWidth > 0;
    // A line only ever shows its stroke.
    const fill = paint.fill && tag !== 'line';
    if (!fill && !stroke) continue;
    const own = geometry(tag, child.attrs);
    if (!own) continue;
    const attrs: Record<string, string> = { ...own };
    if (paint.transform) attrs.transform = paint.transform;
    attrs.fill = fill ? 'currentColor' : 'none';
    if (fill && paint.fillRule === 'evenodd') attrs['fill-rule'] = 'evenodd';
    if (stroke) {
      attrs.stroke = 'currentColor';
      attrs['stroke-width'] = write(paint.strokeWidth);
      if (paint.linecap) attrs['stroke-linecap'] = paint.linecap;
      if (paint.linejoin) attrs['stroke-linejoin'] = paint.linejoin;
    }
    shapes.push({ tag, attrs });
    if (shapes.length > OWN_ICON_MAX_SHAPES) refuse('too-detailed');
  }
}

/** The root's viewBox, from its own or from its width and height. */
function viewBoxOf(svg: Element): string {
  const box = svg.attrs.viewBox ?? svg.attrs.viewbox;
  if (box !== undefined) {
    const parts = box
      .trim()
      .split(/[\s,]+/)
      .map(readNumber);
    if (parts.length !== 4 || parts.some((p) => p === null)) refuse('no-size');
    const [x, y, w, h] = parts as number[];
    if (!(w! > 0) || !(h! > 0)) refuse('no-size');
    return [x!, y!, w!, h!].map(write).join(' ');
  }
  const w = readNumber(svg.attrs.width);
  const h = readNumber(svg.attrs.height);
  if (w === null || h === null || w <= 0 || h <= 0) refuse('no-size');
  return `0 0 ${write(w!)} ${write(h!)}`;
}

/** The cleaned icon as SVG text: the shapes alone, in currentColor. */
function serialize(drawing: OwnIconDrawing): string {
  const shapes = drawing.shapes
    .map(
      ({ tag, attrs }) =>
        `<${tag}${Object.entries(attrs)
          .map(([key, value]) => ` ${key}="${value}"`)
          .join('')}/>`
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${drawing.viewBox}">${shapes}</svg>`;
}

/**
 * Cleans an uploaded SVG for use as an icon (ui#325): refuses one with a
 * script, an event handler or a link to elsewhere, or that can't be drawn as
 * plain shapes, and otherwise answers a new SVG written from scratch with
 * only its shapes, every colour `currentColor`, so it takes the colour of
 * the row's icon tile or the button's words. Keep the `svg` it answers;
 * show OWN_ICON_PROBLEM_WORDS[problem] for a refusal. Cleaning a cleaned
 * icon answers the same text.
 */
export function cleanOwnIcon(text: unknown): OwnIconResult {
  if (typeof text !== 'string' || !text.trim()) return { problem: 'not-svg' };
  if (text.length > OWN_ICON_UPLOAD_MAX) return { problem: 'too-big' };
  try {
    const svg = read(text.replace(/^\uFEFF/, '').trim());
    checkSafe(svg);
    const viewBox = viewBoxOf(svg);
    const base = paintOf(svg, {
      fill: true,
      stroke: false,
      strokeWidth: 1,
      transform: '',
    });
    const shapes: OwnIconShape[] = [];
    if (base) collect(svg, base, shapes);
    if (!shapes.length) return { problem: 'no-shapes' };
    const drawing = { viewBox, shapes };
    const cleaned = serialize(drawing);
    if (cleaned.length > OWN_ICON_MAX) return { problem: 'too-detailed' };
    return { svg: cleaned, drawing };
  } catch (error) {
    if (error instanceof Refused) return { problem: error.problem };
    return { problem: 'not-svg' };
  }
}

/**
 * The drawing of a saved icon, or null when it isn't one a page may draw.
 * Reads it again with cleanOwnIcon, so whatever a page holds, only plain
 * shapes are drawn.
 */
export function ownIconDrawing(svg: unknown): OwnIconDrawing | null {
  if (typeof svg !== 'string' || !svg.trim() || svg.length > OWN_ICON_MAX) {
    return null;
  }
  return cleanOwnIcon(svg).drawing ?? null;
}
