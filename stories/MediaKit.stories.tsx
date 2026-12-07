import type { Meta, StoryObj } from '@storybook/react-vite';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect } from 'storybook/test';
import { MediaKit, noScriptProblems } from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/** A plain logo in one colour with a word on it, for the stories. */
const logo = (fill: string, word: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 48"><rect width="160" height="48" rx="8" fill="${fill}"/><text x="80" y="31" font-family="sans-serif" font-size="20" font-weight="700" text-anchor="middle" fill="#fff">${word}</text></svg>`
  )}`;

const KIT = {
  title: 'Work with me',
  intro:
    'I film slow food from Indian home kitchens. Most of my viewers cook at home three times a week or more.',
  numbers: [
    { value: '124K', label: 'Instagram followers' },
    { value: '58K', label: 'YouTube subscribers' },
    { value: '4.8%', label: 'Engagement' },
    { value: '71%', label: 'Aged 25 to 44' },
    { value: '62%', label: 'In India' },
    { value: '18K', label: 'Newsletter readers' },
  ],
  asOf: 'November 2026',
  rates: [
    {
      name: 'Instagram reel',
      price: '$400',
      detail: 'One 30-second reel, two rounds of changes',
    },
    { name: 'YouTube mention', price: 'From $650' },
    { name: 'Newsletter feature', price: 'On request' },
  ],
  partners: [
    {
      src: logo('#111827', 'Acme'),
      alt: 'Acme',
      href: 'https://example.com/acme',
    },
    { src: logo('#7c2d12', 'Birch'), alt: 'Birch' },
    { alt: 'Cobalt Tea' },
  ],
  href: 'mailto:hello@example.com',
};

const meta = {
  title: 'Blocks/Media kit',
  component: MediaKit,
  tags: ['autodocs'],
  args: KIT,
} satisfies Meta<typeof MediaKit>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Everything a brand asks for: numbers, rates, partners and a way in. */
export const Full: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Work with me' })
    ).toBeVisible();
    // Each part under its own heading, one level down.
    for (const name of ['Audience', 'Rates', 'Worked with'])
      await expect(canvas.getByRole('heading', { name })).toBeVisible();
    // A number is read with what it counts.
    await expect(canvas.getAllByRole('term')).toHaveLength(6);
    await expect(canvas.getByText('124K')).toBeVisible();
    // The date line: the page's words around the date the creator typed.
    await expect(
      canvas.getByText('November 2026').parentElement
    ).toHaveTextContent('As of November 2026');
    await expect(canvas.getByText('From $650')).toBeVisible();
    // A logo is named by its brand; one with no logo is its name.
    await expect(canvas.getByRole('img', { name: 'Acme' })).toBeVisible();
    await expect(canvas.getByText('Cobalt Tea')).toBeVisible();
    const partner = canvas.getByRole('link', { name: 'Acme' });
    await expect(partner).toHaveAttribute('href', 'https://example.com/acme');
    await expectTapSize(partner, 'partner link');
    const contact = canvas.getByRole('link', { name: 'Work with me' });
    await expect(contact).toHaveAttribute('href', 'mailto:hello@example.com');
    await expectTapSize(contact, 'contact button');
    // Nothing to press but links.
    await expect(canvasElement.querySelectorAll('button')).toHaveLength(0);
  },
};

/** On a phone the numbers sit two to a row and nothing runs off the side. */
export const OnAPhone: Story = {
  globals: onScreen('phone'),
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector<HTMLElement>(
      '[data-block="media-kit"]'
    )!;
    await expect(block.scrollWidth).toBeLessThanOrEqual(block.clientWidth);
    const [first, second, third] = Array.from(
      block.querySelectorAll('dl > div')
    ).map((el) => el.getBoundingClientRect());
    await expect(second!.top).toBe(first!.top);
    await expect(third!.top).toBeGreaterThan(first!.top);
  },
};

/** Only what's filled in shows: here two numbers and a button. */
export const OnlyNumbers: Story = {
  args: {
    title: 'Audience',
    intro: undefined,
    numbers: KIT.numbers.slice(0, 2),
    asOf: undefined,
    rates: [],
    partners: [],
    buttonLabel: 'Email me',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term')).toHaveLength(2);
    await expect(canvas.queryByText(/As of/)).toBeNull();
    await expect(canvas.queryByRole('heading', { name: 'Rates' })).toBeNull();
    await expect(
      canvas.queryByRole('heading', { name: 'Worked with' })
    ).toBeNull();
    await expect(canvas.getByRole('link', { name: 'Email me' })).toBeVisible();
  },
};

/** More than fits is left out, and a link that could run code is dropped. */
export const BadSettings: Story = {
  args: {
    numbers: [
      ...KIT.numbers,
      { value: '9', label: 'A seventh number' },
      { value: '', label: 'No number' },
    ],
    href: 'javascript:alert(1)',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('term')).toHaveLength(6);
    await expect(canvas.queryByText('A seventh number')).toBeNull();
    await expect(
      canvas.queryByRole('link', { name: 'Work with me' })
    ).toBeNull();
  },
};

/** The page's language words the headings, the date line and the button. */
export const InGerman: Story = {
  globals: { language: 'de' },
  args: { title: 'Zusammenarbeit' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Publikum' })
    ).toBeVisible();
    await expect(
      canvas.getByText('November 2026').parentElement
    ).toHaveTextContent('Stand: November 2026');
    await expect(
      canvas.getByRole('link', { name: 'Zusammenarbeiten' })
    ).toBeVisible();
  },
};

/** Drawn as a live page draws it: plain HTML that works with no script. */
export const WithNoScript: Story = {
  render: (args) => (
    <div
      data-live-page=""
      // The HTML is ours: the block drawn to a string a moment ago.
      dangerouslySetInnerHTML={{
        __html: renderToStaticMarkup(<MediaKit {...args} />),
      }}
    />
  ),
  play: async ({ canvasElement }) => {
    const html = canvasElement.querySelector('[data-live-page]')!.innerHTML;
    await expect(noScriptProblems(html)).toEqual([]);
    await expect(
      canvasElement.querySelector('a[href="mailto:hello@example.com"]')
    ).toBeVisible();
  },
};
