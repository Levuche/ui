import type { Meta, StoryObj } from '@storybook/react-vite';
import type { FormEvent } from 'react';
import { expect, fn } from 'storybook/test';
import {
  BookingCard,
  LeadMagnet,
  MembershipCard,
  type ItemSell,
  type SellState,
} from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';
import { wholeText } from './whole-text';

const meta = {
  title: 'Blocks/Offers',
  component: BookingCard,
  tags: ['autodocs'],
  args: {
    title: 'Origin story review',
    detail: 'I read your script and tell you what to cut.',
    duration: '30 min',
    price: '$40',
    href: 'https://example.com/book',
  },
} satisfies Meta<typeof BookingCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A call to book: length, price and a link to the booking page. */
export const Booking: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Origin story review' })
    ).toBeVisible();
    await expect(canvas.getByText('30 min')).toBeVisible();
    const book = canvas.getByRole('link', { name: 'Book a call' });
    await expect(book).toHaveAttribute('href', 'https://example.com/book');
    await expectTapSize(book, 'book button');
  },
};

export const FreeCall: Story = {
  args: { price: 'Free', duration: '15 min', buttonLabel: 'Pick a time' },
};

/*
 * A booking card that sells (ui#193): `sell` names one of the creator's
 * booking products, whose length and price the app fills in, and the press
 * is a plain link to the buy page, where the buyer picks a time.
 */
const SESSION: ItemSell = {
  itemId: 'call1',
  variantId: 'session',
  priceId: 'usd',
};
const RULE = 'Free to cancel until 24 hours before';

/** On sale: "See times" links to the buy page; the rule sits under the price. */
export const BookingOnSale: Story = {
  args: {
    href: undefined,
    sell: SESSION,
    buyHref: '/buy/b1',
    policyLine: RULE,
  },
  globals: onScreen('small'),
  play: async ({ canvas, canvasElement }) => {
    const times = canvas.getByRole('link', { name: 'See times' });
    await expect(times).toHaveAttribute('href', '/buy/b1');
    await expect(times).not.toHaveAttribute('target');
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvasElement.querySelector('[data-sell]')).toBeNull();
    await expect(canvas.getByText('30 min')).toBeVisible();
    await expect(canvas.getByText(RULE)).toBeVisible();
    await expectTapSize(times, 'see times link');
    // Nothing spills off a 320 px phone.
    const root = document.documentElement;
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
  },
};

/** A free intro call: the product says Free. */
export const BookingFree: Story = {
  args: {
    ...BookingOnSale.args,
    title: 'Free intro call',
    price: 'Free',
    duration: '15 min',
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Free')).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'See times' })).toBeVisible();
  },
};

/** A small group class: the same card, the buy page asks how many seats. */
export const BookingGroupSession: Story = {
  args: {
    ...BookingOnSale.args,
    title: 'Sourdough class, 6 seats',
    duration: '90 min',
    policyLine: 'Free to cancel until 2 days before',
  },
  globals: onScreen('desktop'),
};

const CLOSED: [SellState, string][] = [
  ['sold_out', 'Sold out'],
  ['unavailable', 'Not on sale right now'],
  ['not_taking_orders', 'Not taking orders right now'],
];

/** Each state the app can give: words, never a link. */
export const BookingStates: Story = {
  render: (args) => (
    <div className="flex flex-col gap-4">
      {CLOSED.map(([sellState]) => (
        <BookingCard key={sellState} {...args} sellState={sellState} />
      ))}
    </div>
  ),
  args: { ...BookingOnSale.args },
  play: async ({ canvas }) => {
    for (const [, words] of CLOSED) {
      await expect(canvas.getByText(words)).toBeVisible();
    }
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** The app gave no buy page: not on sale, never a link that goes nowhere. */
export const BookingNoBuyPage: Story = {
  args: { ...BookingOnSale.args, buyHref: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Not on sale right now')).toBeVisible();
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};

/** The longest words on the narrowest phone: a long title, rule and length. */
export const BookingLongWords: Story = {
  args: {
    ...BookingOnSale.args,
    title: 'Ninety-minute deep-dive portfolio and pricing review',
    duration: '1 hr 30 min',
    policyLine:
      'Free to cancel until 48 hours before; move it twice, up to 2 hours before. Pneumonoultramicroscopicsilicovolcanoconiosis',
  },
  globals: onScreen('small'),
  play: async () => {
    const root = document.documentElement;
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
  },
};

/** A membership tier; `featured` marks the one to pick. */
export const Membership: StoryObj<typeof MembershipCard> = {
  render: () => (
    <MembershipCard
      title="Insiders"
      price="$5"
      period="month"
      perks={[
        'A bonus story every week',
        'Early access to new packs',
        'Ask me anything, once a month',
      ]}
      href="https://example.com/join"
      featured
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await expect(canvas.getByText(wholeText('/ month'))).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Join' })).toHaveAttribute(
      'href',
      'https://example.com/join'
    );
  },
};

/**
 * Paid once (ui#164): with no period, nothing like "/ month" is filled in,
 * and a period typed with its own slash ("/month") isn't doubled.
 */
export const MembershipPaidOnce: StoryObj<typeof MembershipCard> = {
  render: () => (
    <div className="grid gap-4">
      <MembershipCard
        title="The full course"
        price="297 €"
        perks={['Twelve lessons', 'Yours to keep']}
        href="https://example.com/join"
      />
      <MembershipCard
        title="Monthly calls"
        price="$40"
        period="/month"
        perks={['Two calls a month']}
        href="https://example.com/calls"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const [course, calls] = canvas.getAllByRole('article');
    await expect(course!.textContent).toContain('297 €');
    await expect(course!.textContent).not.toContain('/');
    await expect(calls!.textContent).toContain('/ month');
    await expect(calls!.textContent).not.toContain('/ /');
  },
};

/**
 * A free start and how it renews, in the app's words under the price
 * (ui#199). Long words wrap on a small phone and the button stays tappable.
 */
export const MembershipWithTrial: StoryObj<typeof MembershipCard> = {
  globals: onScreen('small'),
  render: () => (
    <MembershipCard
      title="Insiders"
      price="$5"
      period="month"
      trialLine="Free for 7 days, then $5 a month"
      renewsLine="Renews every month until you cancel, which you can do any time from your account"
      perks={['A bonus story every week']}
      href="https://example.com/join"
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByText('Free for 7 days, then $5 a month')
    ).toBeVisible();
    await expect(canvas.getByText(/^Renews every month/)).toBeVisible();
    // Nothing runs wider than the screen.
    const card = canvasElement.querySelector('article')!;
    await expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth + 1);
    await expectTapSize(canvas.getByRole('link', { name: 'Join' }), 'join');
  },
};

const onFree = fn((event: FormEvent<HTMLFormElement>) =>
  event.preventDefault()
);

/** A free guide for an email address; the address is checked first. */
export const FreeGuide: StoryObj<typeof LeadMagnet> = {
  render: () => (
    <LeadMagnet
      title="The origin story checklist"
      detail="One page to plan your next video."
      onSubmit={onFree}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    onFree.mockClear();
    const email = canvas.getByRole('textbox', { name: 'Email' });
    const send = canvas.getByRole('button', { name: 'Send it to me' });
    await expectTapSize(email, 'email box');
    await userEvent.type(email, 'nope');
    await userEvent.click(send);
    await expect(onFree).not.toHaveBeenCalled();
    await userEvent.clear(email);
    await userEvent.type(email, 'reader@example.com');
    await userEvent.click(send);
    await expect(onFree).toHaveBeenCalledOnce();
  },
};

/*
 * A free product on a creator's page (ui#192): no script and no form. The
 * lead magnet is a plain "Get it free" link to the product's own page,
 * where the fan types their email. Shown at 320 px.
 */

const GUIDE: ItemSell = { itemId: 'guide', variantId: 'v1', priceId: 'p1' };
const SMALL = onScreen('small');

/** Checks a lead magnet drawn as a link: where it goes, its size, no form. */
async function expectClaimLink(canvasElement: HTMLElement, href: string) {
  const block = canvasElement.querySelector<HTMLElement>(
    '[data-block="lead-magnet"]'
  );
  await expect(block).not.toBeNull();
  await expect(block!.querySelector('form, input, button')).toBeNull();
  const links = [...block!.querySelectorAll('a')];
  await expect(links).toHaveLength(1);
  await expect(links[0]).toHaveAttribute('href', href);
  await expect(links[0].textContent?.trim()).toBe('Get it free');
  await expectTapSize(links[0], 'get it free link');
  // Nothing spills past the screen.
  await expect(block!.scrollWidth).toBeLessThanOrEqual(block!.clientWidth + 1);
  return block!;
}

/** On a creator's page: one link to the free product's page. */
export const FreeGuideOnACreatorsPage: StoryObj<typeof LeadMagnet> = {
  globals: SMALL,
  render: () => (
    <LeadMagnet
      title="The origin story checklist"
      detail="One page to plan your next video."
      sell={GUIDE}
      buyHref="/buy/guide"
    />
  ),
  play: async ({ canvasElement }) => {
    await expectClaimLink(canvasElement, '/buy/guide');
  },
};

/** The same, dark. */
export const FreeGuideOnACreatorsPageDark: StoryObj<typeof LeadMagnet> = {
  ...FreeGuideOnACreatorsPage,
  globals: { ...SMALL, theme: 'dark' },
};

/** The same, right to left. */
export const FreeGuideOnACreatorsPageRightToLeft: StoryObj<typeof LeadMagnet> =
  {
    ...FreeGuideOnACreatorsPage,
    globals: { ...SMALL, direction: 'rtl' },
    play: async ({ canvasElement }) => {
      const block = await expectClaimLink(canvasElement, '/buy/guide');
      await expect(getComputedStyle(block).direction).toBe('rtl');
    },
  };

/** Long words on a small phone still fit. */
export const FreeGuideLongWords: StoryObj<typeof LeadMagnet> = {
  globals: SMALL,
  render: () => (
    <LeadMagnet
      title="Das vollständige Arbeitsbuch zur Entstehungsgeschichte deiner Figuren"
      detail="Eine Seite, um dein nächstes Video zu planen, mit Beispielen und Vorlagen."
      sell={GUIDE}
      buyHref="/buy/guide"
    />
  ),
  play: async ({ canvasElement }) => {
    await expectClaimLink(canvasElement, '/buy/guide');
  },
};

/** None left: the link becomes a plain label. */
export const FreeGuideSoldOut: StoryObj<typeof LeadMagnet> = {
  globals: SMALL,
  render: () => (
    <LeadMagnet
      title="The origin story checklist"
      sell={GUIDE}
      buyHref="/buy/guide"
      sellState="sold_out"
    />
  ),
  play: async ({ canvasElement }) => {
    const block = canvasElement.querySelector('[data-block="lead-magnet"]')!;
    await expect(block.querySelector('a, form, input, button')).toBeNull();
    await expect(block.textContent).toContain('Sold out');
  },
};
