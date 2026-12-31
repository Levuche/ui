import type { CSSProperties } from 'react';
import {
  colorHex,
  contrastRatio,
  mixHex,
  readableOn,
  TEXT_CONTRAST,
} from './contrast';

/*
 * A certificate's paper: its size, its look and its colours. It's a printed
 * thing, so it keeps its own colours in a light and a dark theme, and every
 * word on it reads at 4.5:1 whatever the creator picked.
 */

/** The paper it's printed on, sideways. */
export const CERTIFICATE_PAPERS = ['a4', 'letter'] as const;
export type CertificatePaper = (typeof CERTIFICATE_PAPERS)[number];

/** Width and height in mm; the height a hair short, so it stays one page. */
const SIZES: Record<
  CertificatePaper,
  { css: string; ratio: string; height: string }
> = {
  a4: { css: 'A4 landscape', ratio: '297 / 210', height: '209.5mm' },
  letter: { css: 'letter landscape', ratio: '11 / 8.5', height: '215.4mm' },
};

/** A paper, or A4 for one it doesn't know. */
export const certificatePaper = (paper: unknown): CertificatePaper =>
  CERTIFICATE_PAPERS.find((one) => one === paper) ?? 'a4';

/** The sheet's own proportions, for its `aspect-ratio`. */
export const certificateRatio = (paper: CertificatePaper) => SIZES[paper].ratio;

/** How it's drawn: a line around it, a band down its side, or neither. */
export const CERTIFICATE_STYLES = ['frame', 'band', 'plain'] as const;
export type CertificateStyle = (typeof CERTIFICATE_STYLES)[number];

/** What the creator picked for the look. */
export interface CertificateDesign {
  style?: CertificateStyle;
  /** The paper's colour, white when left out. */
  paper?: string;
  /** The words' colour. */
  ink?: string;
  /** The line's or band's colour, and the certificate's name. */
  accent?: string;
}

/** A certificate's colours as #rrggbb, each readable where it's used. */
export interface CertificateColors {
  paper: string;
  ink: string;
  /** For the small words. */
  soft: string;
  accent: string;
  onAccent: string;
}

const PAPER = '#ffffff';
const INK = '#1f2430';
const ACCENT = '#8a5a12';

/**
 * The design's colours, made readable: words and the accent are moved in
 * lightness, in their own hue, only as far as 4.5:1 on the paper asks. A
 * colour that isn't a plain one is left out.
 */
export function certificateColors(
  design: CertificateDesign = {}
): CertificateColors {
  const paper = colorHex(design.paper ?? '') ?? PAPER;
  const reads = (color: string, on: string) =>
    readableOn(color, on, TEXT_CONTRAST) ?? INK;
  const ink = reads(colorHex(design.ink ?? '') ?? INK, paper);
  const accent = reads(colorHex(design.accent ?? '') ?? ACCENT, paper);
  const soft = reads(mixHex(ink, 0.78, paper) ?? ink, paper);
  return { paper, ink, soft, accent, onAccent: reads(paper, accent) };
}

/** Whether a design's words had to be moved to be read, for an editor. */
export function certificateDesignMoved(
  design: CertificateDesign = {}
): ('ink' | 'accent')[] {
  const paper = colorHex(design.paper ?? '') ?? PAPER;
  return (['ink', 'accent'] as const).filter((key) => {
    const picked = colorHex(design[key] ?? '');
    return (
      picked !== null &&
      (contrastRatio(picked, paper) ?? TEXT_CONTRAST) < TEXT_CONTRAST
    );
  });
}

/**
 * The site's colours, swapped for the certificate's inside its sheet, so
 * what's drawn there takes the paper's, never the page's.
 */
export function certificateStyle(
  design: CertificateDesign | undefined,
  paper: CertificatePaper
): CSSProperties {
  const colors = certificateColors(design);
  return {
    '--site-bg': colors.paper,
    '--site-text': colors.ink,
    '--site-text-2': colors.soft,
    '--site-link': colors.accent,
    '--site-accent': colors.accent,
    '--site-on-accent': colors.onAccent,
    '--site-border': mixHex(colors.ink, 0.25, colors.paper) ?? colors.soft,
    '--certificate-ratio': SIZES[paper].ratio,
    colorScheme: 'light',
    // Browsers leave backgrounds out when they print, unless asked.
    printColorAdjust: 'exact',
    WebkitPrintColorAdjust: 'exact',
  } as CSSProperties;
}

/**
 * The style sheet that prints the certificate alone, on one page of its
 * paper with no margins: everything that isn't the sheet or around it is
 * left out. It holds fixed words only, so it can go in a <style>.
 */
export function certificatePrintCss(paper: CertificatePaper): string {
  const sheet = '[data-certificate-sheet]';
  return `@page{size:${SIZES[paper].css};margin:0}@media print{html,body,body :has(${sheet}){display:block!important;width:auto!important;max-width:none!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;background:none!important}body :not(:has(${sheet}),${sheet},${sheet} *){display:none!important}${sheet}{width:100%!important;height:${SIZES[paper].height}!important;aspect-ratio:auto!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:hidden;break-inside:avoid}}`;
}

/** The most letters in a name on a certificate. */
export const CERTIFICATE_NAME_MAX = 80;

/** A size step for words by their length, so a long name still fits. */
export const certificateFit = (
  words: string,
  long: number,
  longest: number
): 0 | 1 | 2 => (words.length > longest ? 2 : words.length > long ? 1 : 0);
