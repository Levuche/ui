import type { CategoryId } from './types';

/*
 * The made-up brands shown as pages of tiles (layouts.ts, `tiles`): two in
 * each category, built after the category's own 20 so that those keep their
 * addresses, layouts and themes. No name here is anyone's real page.
 */
export const TILE_BRANDS: Record<
  CategoryId,
  [name: string, tagline: string, highlight: string][]
> = {
  food: [
    [
      'Hearthwood Loaves',
      'Wood-fired bakes and the recipes behind them.',
      'Wood-fired bakes',
    ],
    [
      'Slow Jar Ferments',
      'Small-batch ferments, classes and a monthly jar.',
      'a monthly jar',
    ],
  ],
  fitness: [
    [
      'Northlight Reps',
      'Short strength sessions you can do before work.',
      'before work',
    ],
    [
      'Tidewater Stretch',
      'Mobility for desk backs, one calm video at a time.',
      'desk backs',
    ],
  ],
  music: [
    [
      'Amber Reverb',
      'Dream pop, tour dates and tapes by post.',
      'tapes by post',
    ],
    [
      'Copper Hollow',
      'Fingerstyle guitar lessons and a new tune each month.',
      'a new tune each month',
    ],
  ],
  art: [
    [
      'Inkwell Orchard',
      'Linocut prints of gardens that never existed.',
      'Linocut prints',
    ],
    [
      'Paper Comet',
      'Risograph zines, stickers and open studio days.',
      'open studio days',
    ],
  ],
  beauty: [
    [
      'Dewpoint Atelier',
      'Skin-first make-up looks for real mornings.',
      'real mornings',
    ],
    [
      'Gloss & Gather',
      'Braids, colour and honest product notes.',
      'honest product notes',
    ],
  ],
  coaching: [
    [
      'Second Draft Days',
      'Coaching for people changing careers after forty.',
      'changing careers',
    ],
    [
      'Quiet Compass',
      'Clear weekly plans for overloaded team leads.',
      'weekly plans',
    ],
  ],
  digital: [
    [
      'Pixel Larder',
      'Templates and presets for people who ship on Fridays.',
      'Templates and presets',
    ],
    [
      'Tabstop Supply',
      'Notion kits, fonts and tiny tools for makers.',
      'tiny tools',
    ],
  ],
  writers: [
    [
      'Margin Weather',
      'Essays on small towns, in your inbox on Sundays.',
      'on Sundays',
    ],
    [
      'The Slow Chapter',
      'A serial novel, one chapter a week, with audio.',
      'one chapter a week',
    ],
  ],
  local: [
    [
      'Kettle & Kerb',
      'A corner café with bikes outside and cake inside.',
      'cake inside',
    ],
    [
      'Fern Street Repairs',
      'Shoes, bags and zips mended while you shop.',
      'mended while you shop',
    ],
  ],
  travel: [
    [
      'Saltmap Journal',
      'Slow coastal routes by train, ferry and foot.',
      'by train, ferry and foot',
    ],
    [
      'Last Light Trails',
      'Weekend hikes with maps you can keep.',
      'maps you can keep',
    ],
  ],
};
