import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  BuyLink,
  BUY_SUMMARY_STATES,
  BuySummary,
  CreatorTheme,
  OrderSummary,
  SITE_LOOK_NAMES,
  SITE_LOOKS,
  SaleSplit,
  lookTheme,
  type OrderDelivery,
  type PageLanguage,
  type SellState,
} from '../src';
import { SAMPLE_PICTURE } from './block-samples';
import { expectTapSize } from './expect-tap-size';
import { LANGUAGES } from './languages';
import { onScreen } from './screens';

/*
 * What a buyer sees around a sale, on the creator's own address: the buy
 * link on the page, the buy page (/buy/<section>) and the order page
 * (/order/<order>). None of them runs a script. Every state, on the
 * narrowest phone, light and dark, and in each page language.
 *
 * The prices and fee numbers here are examples for the stories only: the
 * app passes the real ones (kit's feeSplit for the split).
 */

const SELLER = 'Desi Origins';

/** An example product and its seller, as the app would pass them. */
const PRODUCT = {
  title: 'Weeknight dinners',
  detail: '24 recipes, PDF',
  image: SAMPLE_PICTURE,
  // Example price only.
  price: '$9',
  seller: SELLER,
  termsHref: '/terms',
  refundHref: '/refunds',
  privacyHref: '/privacy',
  refundText:
    'Ask within **14 days** if a file doesn’t open, and you get your money back.',
  smallPrint:
    'Payments are handled on a secure payment page. Levuche runs this page for the seller.',
  action: '/buy/b1',
  backHref: '/',
  retryHref: '/buy/b1',
};

/** No script anywhere in the story. */
async function expectNoScript(root: HTMLElement) {
  await expect(root.querySelector('script')).toBeNull();
  await expect(root.querySelector('[data-sell]')).toBeNull();
}

const SMALL = onScreen('small');
const DARK = { ...SMALL, theme: 'dark' };

const meta = {
  title: 'Selling/Buyer pages',
  component: BuySummary,
  args: PRODUCT,
} satisfies Meta<typeof BuySummary>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The buy page: the product, "Sold by", the terms, name and email. */
export const Buy: Story = {
  globals: SMALL,
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Weeknight dinners' })
    ).toBeVisible();
    await expect(canvas.getByText(`Sold by ${SELLER}`)).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Terms' })).toHaveAttribute(
      'href',
      '/terms'
    );
    await expect(
      canvas.getByRole('link', { name: 'Refund policy' })
    ).toHaveAttribute('href', '/refunds');
    await expect(
      canvas.getByRole('link', { name: 'Privacy policy' })
    ).toHaveAttribute('href', '/privacy');
    await expect(
      canvas.getByRole('heading', { level: 2, name: 'Refunds' })
    ).toBeVisible();
    const name = canvas.getByRole('textbox', { name: 'Your name' });
    await expect(name).toHaveAttribute('autocomplete', 'name');
    await expect(name).toBeRequired();
    const email = canvas.getByRole('textbox', { name: 'Your email' });
    await expect(email).toHaveAttribute('type', 'email');
    await expect(email).toHaveAttribute('autocomplete', 'email');
    await expect(email).toHaveAccessibleDescription('Your receipt goes here.');
    // No EU box unless the app turns it on.
    await expect(canvas.queryByRole('checkbox')).toBeNull();
    const pay = canvas.getByRole('button', { name: 'Continue to payment' });
    await expect(pay).toHaveAttribute('type', 'submit');
    const form = pay.closest('form')!;
    await expect(form).toHaveAttribute('method', 'post');
    await expect(form).toHaveAttribute('action', '/buy/b1');
  },
};

/** The same in the dark. */
export const BuyDark: Story = {
  globals: DARK,
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'Continue to payment' })
    ).toBeVisible();
  },
};

/** With the EU box on: it must be ticked to continue. */
export const BuyWithEuBox: Story = {
  globals: SMALL,
  args: {
    euConsent:
      'Start my download now. I understand I lose my 14-day right to cancel once it starts.',
  },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: /right to cancel/ });
    await expect(box).toBeRequired();
    await expect(box).toHaveAttribute('name', 'euConsent');
    await expect(box).toHaveAttribute('value', 'yes');
  },
};

/** Drawn again after the app's check: what was typed, and what to fix. */
export const BuyChecked: Story = {
  globals: DARK,
  args: {
    euConsent:
      'Start my download now. I understand I lose my 14-day right to cancel once it starts.',
    values: { name: 'Asha', email: 'not-an-email' },
    invalid: { email: true, euConsent: true },
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('textbox', { name: 'Your name' })
    ).toHaveValue('Asha');
    const email = canvas.getByRole('textbox', { name: 'Your email' });
    await expect(email).toBeInvalid();
    await expect(email).toHaveAccessibleDescription(
      'Your receipt goes here. Add an email address, like name@example.com.'
    );
    await expect(canvas.getByRole('checkbox')).toHaveAccessibleDescription(
      'Tick the box to continue.'
    );
  },
};

/*
 * Pay what you want: the buyer types their own amount in place of the price
 * line. The currencies and amounts are examples only: the app writes them
 * from the price the creator confirmed.
 */
const PAY_WHAT_YOU_WANT = {
  usd: {
    currencyLabel: 'USD',
    decimals: 2,
    minimumText: '$5.00',
    maximumText: '$50.00',
    min: '5.00',
    max: '50.00',
    suggested: '10.00',
  },
  eur: {
    currencyLabel: 'EUR',
    decimals: 2,
    minimumText: '5,00 €',
    suggested: '8.00',
  },
  inr: {
    currencyLabel: 'INR',
    decimals: 2,
    minimumText: '₹199.00',
    maximumText: '₹4,999.00',
    suggested: '499.00',
  },
  jpy: {
    currencyLabel: 'JPY',
    decimals: 0,
    minimumText: '¥500',
    maximumText: '¥10,000',
    suggested: '1000',
  },
} as const;

/** The amount box, its label and hints, in place of the price line. */
const amountStory = (
  currency: keyof typeof PAY_WHAT_YOU_WANT,
  step: string,
  hint: string,
  dark = false
): Story => ({
  globals: dark ? DARK : SMALL,
  args: { price: undefined, amount: PAY_WHAT_YOU_WANT[currency] },
  play: async ({ canvas, canvasElement }) => {
    const amount = PAY_WHAT_YOU_WANT[currency];
    await expectNoScript(canvasElement);
    await expect(canvasElement.querySelector('[data-price]')).toBeNull();
    const box = canvas.getByRole('spinbutton', {
      name: `Your price (${amount.currencyLabel})`,
    });
    await expect(box).toBeVisible();
    await expect(box).toBeRequired();
    await expect(box).toHaveAttribute('name', 'amount');
    await expect(box).toHaveAttribute('step', step);
    // The box holds the buyer to the product's own limits, when the app
    // gives them; without, it keeps min="0" and no most.
    await expect(box).toHaveAttribute(
      'min',
      'min' in amount ? amount.min : '0'
    );
    if ('max' in amount) await expect(box).toHaveAttribute('max', amount.max);
    else await expect(box).not.toHaveAttribute('max');
    await expect(box).toHaveValue(Number(amount.suggested));
    await expect(box).toHaveAccessibleDescription(hint);
    // It posts with the buy form, though it sits above the terms.
    const pay = canvas.getByRole('button', { name: 'Continue to payment' });
    await expect((box as HTMLInputElement).form).toBe(pay.closest('form'));
    // Nothing runs off the side of the narrowest phone.
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth
    );
  },
});

export const PayWhatYouWantUsd = amountStory(
  'usd',
  '0.01',
  'At least $5.00 Up to $50.00'
);
export const PayWhatYouWantEur = amountStory(
  'eur',
  '0.01',
  'At least 5,00 €',
  true
);
export const PayWhatYouWantInr = amountStory(
  'inr',
  '0.01',
  'At least ₹199.00 Up to ₹4,999.00'
);
/** Yen has no decimals: the box steps by whole yen. */
export const PayWhatYouWantJpy = amountStory(
  'jpy',
  '1',
  'At least ¥500 Up to ¥10,000',
  true
);

/** Drawn again after the app refused the amount: what was typed, and why. */
const refusedStory = (
  problem: 'too-low' | 'too-high' | 'not-an-amount',
  value: string,
  words: string,
  dark = false
): Story => ({
  globals: dark ? DARK : SMALL,
  args: {
    price: undefined,
    amount: { ...PAY_WHAT_YOU_WANT.usd, value },
    values: { name: 'Asha', email: 'asha@example.com' },
    invalid: { amount: problem },
  },
  play: async ({ canvas }) => {
    const box = canvas.getByRole('spinbutton', { name: 'Your price (USD)' });
    await expect(box).toHaveAttribute('aria-invalid', 'true');
    await expect(box).toHaveAccessibleDescription(
      `At least $5.00 Up to $50.00 ${words}`
    );
    await expect(canvas.getByText(words)).toBeVisible();
    await expect(
      canvas.getByRole('textbox', { name: 'Your name' })
    ).toHaveValue('Asha');
  },
});

export const PayWhatYouWantTooLow = refusedStory(
  'too-low',
  '2',
  'Pay at least $5.00.'
);
export const PayWhatYouWantTooHigh = refusedStory(
  'too-high',
  '80',
  'Pay at most $50.00.',
  true
);
export const PayWhatYouWantNotAnAmount = refusedStory(
  'not-an-amount',
  '',
  'Enter an amount in numbers.'
);

/** Right to left: the label, box and hints start from the right. */
export const PayWhatYouWantRightToLeft: Story = {
  globals: { ...SMALL, direction: 'rtl' },
  args: {
    price: undefined,
    amount: PAY_WHAT_YOU_WANT.usd,
    invalid: { amount: 'too-low' },
  },
  play: async ({ canvas, canvasElement }) => {
    const box = canvas.getByRole('spinbutton', { name: 'Your price (USD)' });
    await expect(getComputedStyle(box).direction).toBe('rtl');
    const label = canvas.getByText('Your price (USD)');
    // The label starts at the box's right edge, not its left.
    await expect(
      Math.abs(
        label.getBoundingClientRect().right - box.getBoundingClientRect().right
      )
    ).toBeLessThan(2);
    await expect(canvas.getByText('Pay at least $5.00.')).toBeVisible();
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth
    );
  },
};

/*
 * Everything the buy page can say before the form (ui#187): whether tax is
 * in the price, the refund window, the refund text cut to its first
 * paragraph with a link to the whole policy, and more policies, such as
 * Levuche's own Privacy notice.
 */
const FULL = {
  tax: 'added',
  refundWindowDays: 14,
  refundText:
    'Ask within **14 days** if a file doesn’t open, and you get your money back.\n\nRefunds go back to the card you paid with. Allow up to 10 days for it to show.',
  policies: [
    { label: 'Levuche Privacy notice', href: '/legal/privacy' },
    { label: 'Shipping', href: '/shipping' },
  ],
} as const;

/** Checks the parts every full buy page has, on any screen. */
async function expectFullBuy(
  canvas: Parameters<NonNullable<Story['play']>>[0]['canvas'],
  canvasElement: HTMLElement
) {
  await expectNoScript(canvasElement);
  await expect(
    canvas.getByText('Any tax is added before you pay.')
  ).toBeVisible();
  await expect(
    canvas.getByText('You can ask for a refund up to 14 days after buying.')
  ).toBeVisible();
  // Only the first paragraph, and a way to read the rest.
  await expect(canvas.queryByText(/Allow up to 10 days/)).toBeNull();
  const more = canvasElement.querySelector('[data-refund-more]')!;
  await expect(more.querySelector('a')).toHaveAttribute('href', '/refunds');
  const policies = canvas.getByRole('navigation', { name: 'Policies' });
  await expect(policies.querySelectorAll('a')).toHaveLength(2);
  await expect(
    canvas.getByRole('link', { name: 'Levuche Privacy notice' })
  ).toHaveAttribute('href', '/legal/privacy');
  // "Sold by" stays at the top, above the price.
  const soldBy = canvasElement.querySelector('[data-sold-by]')!;
  const price = canvasElement.querySelector('[data-price]')!;
  await expect(
    soldBy.getBoundingClientRect().top < price.getBoundingClientRect().top
  ).toBe(true);
  // The tax line sits right under the price.
  const tax = canvasElement.querySelector('[data-tax-note]')!;
  await expect(price.nextElementSibling).toBe(tax);
  // Every press is a link or the form's one submit button.
  for (const button of canvasElement.querySelectorAll('button')) {
    await expect(button).toHaveAttribute('type', 'submit');
  }
  // Nothing runs off the side.
  await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
    canvasElement.clientWidth
  );
  // Every press is big enough to tap.
  for (const press of canvasElement.querySelectorAll<HTMLElement>(
    'button, input'
  )) {
    if ((press as HTMLInputElement).type === 'checkbox') continue;
    await expect(press.getBoundingClientRect().height).toBeGreaterThanOrEqual(
      44
    );
  }
}

/** The whole buy page: tax, refund window, cut refund text, more policies. */
const fullBuy = (
  screen: 'small' | 'tablet' | 'desktop',
  dark = false
): Story => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  args: FULL,
  play: async ({ canvas, canvasElement }) =>
    expectFullBuy(canvas, canvasElement),
});

export const BuyEverything = fullBuy('small');
export const BuyEverythingDark = fullBuy('small', true);
export const BuyEverythingTablet = fullBuy('tablet');
export const BuyEverythingDesktop = fullBuy('desktop', true);

/** A creator's own theme: their colours and fonts on the buy page. */
export const BuyCustomTheme: Story = {
  globals: { ...SMALL, theme: 'custom' },
  args: FULL,
  play: async ({ canvas, canvasElement }) =>
    expectFullBuy(canvas, canvasElement),
};

/** Right to left: the whole page starts from the right. */
export const BuyRightToLeft: Story = {
  globals: { ...SMALL, direction: 'rtl' },
  args: { ...FULL, euConsent: 'Start my download now.' },
  play: async ({ canvas, canvasElement }) => {
    await expectFullBuy(canvas, canvasElement);
    const section = canvasElement.querySelector<HTMLElement>(
      '[data-checkout="buy"]'
    )!;
    await expect(getComputedStyle(section).direction).toBe('rtl');
    // The heading's words end at the right edge of the column.
    const heading = canvas.getByRole('heading', { level: 1 });
    const range = document.createRange();
    range.selectNodeContents(heading);
    await expect(
      Math.abs(
        range.getBoundingClientRect().right -
          heading.getBoundingClientRect().right
      )
    ).toBeLessThan(2);
  },
};

/** The fewest words: no picture, detail, refund or policies. */
export const BuyShortest: Story = {
  globals: SMALL,
  args: {
    title: 'Zine',
    detail: undefined,
    image: undefined,
    price: '$1',
    seller: 'Jo',
    refundText: undefined,
    privacyHref: undefined,
    termsHref: undefined,
    refundHref: undefined,
    smallPrint: undefined,
  },
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Zine' })
    ).toBeVisible();
    // No empty picture, refund part or links.
    await expect(canvasElement.querySelector('img')).toBeNull();
    await expect(canvasElement.querySelector('[data-refund]')).toBeNull();
    await expect(canvasElement.querySelector('nav')).toBeNull();
    // The policies are named as words with no page to link to.
    await expect(canvas.getByText(/Terms and Refund policy/)).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Continue to payment' })
    ).toBeVisible();
  },
};

/** The longest words a seller might set: they wrap and never overflow. */
export const BuyLongest: Story = {
  globals: SMALL,
  args: {
    ...FULL,
    title:
      'The complete weeknight dinners collection: 120 recipes, shopping lists and a meal planner for every season',
    detail:
      'A 340-page PDF with photographs, a printable planner, a pantry checklist and video links for the trickier steps',
    seller: 'Desi Origins Kitchen and Supper Club of Northern California',
    price: '$1,249.99',
    taxNote:
      'Includes $112.50 sales tax for the state you’re buying from, worked out from your address',
    policies: [
      { label: 'Levuche Privacy notice for buyers', href: '/legal/privacy' },
      { label: 'Shipping and delivery times', href: '/shipping' },
      { label: 'Accessibility statement', href: '/accessibility' },
      // A word with no place to break, and an email.
      { label: 'Supperclubrecipesandplannersforeveryseason', href: '/terms' },
      { label: 'orders@desiorigins.example', href: '/contact' },
    ],
  },
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(canvas.getByText(/Includes \$112.50 sales tax/)).toBeVisible();
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth
    );
    // Every line fits inside the column.
    const column = canvasElement
      .querySelector('[data-checkout="buy"]')!
      .getBoundingClientRect();
    for (const part of canvasElement.querySelectorAll(
      '[data-checkout="buy"] *'
    )) {
      const box = part.getBoundingClientRect();
      if (box.width === 0) continue;
      await expect(box.right).toBeLessThanOrEqual(column.right + 1);
    }
  },
};

/** Tax in the price, and the app's own tax line beside the buyer's amount. */
export const BuyTaxLines: Story = {
  globals: SMALL,
  render: (args) => (
    <div className="flex flex-col gap-10">
      <BuySummary {...args} headingAs="h2" tax="included" />
      <BuySummary
        {...args}
        headingAs="h2"
        price={undefined}
        amount={PAY_WHAT_YOU_WANT.inr}
        taxNote="GST is included in your price."
      />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Tax included.')).toBeVisible();
    await expect(
      canvas.getByText('GST is included in your price.')
    ).toBeVisible();
  },
};

/**
 * The buy page in every ready-made look, light and dark: the theme decides
 * every colour, corner and font, and the accessibility check reads them all.
 */
export const BuyEveryLook: Story = {
  globals: onScreen('desktop'),
  render: (args) => (
    <div className="grid gap-4 sm:grid-cols-2">
      {SITE_LOOK_NAMES.flatMap((name) =>
        (['light', 'dark'] as const).map((scheme) => (
          <CreatorTheme
            key={`${name}-${scheme}`}
            theme={lookTheme(name, 'auto')}
            scheme={scheme}
            data-version={`${name}-${scheme}`}
            className="p-5"
          >
            <BuySummary {...args} {...FULL} headingAs="h2" />
          </CreatorTheme>
        ))
      )}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getAllByRole('button', { name: 'Continue to payment' })
    ).toHaveLength(SITE_LOOK_NAMES.length * 2);
    for (const name of SITE_LOOK_NAMES) {
      await expect(
        canvasElement.querySelector(`[data-version="${name}-dark"]`)
      ).toHaveAttribute('data-site', 'dark');
      await expect(SITE_LOOKS[name].title.length).toBeGreaterThan(0);
    }
  },
};

/** Each state where it can't be bought: why, and the way back. */
const closedStory = (
  state:
    | 'sold-out'
    | 'not-on-sale'
    | 'not-taking-orders'
    | 'busy'
    | 'not-sold-here'
    | 'no-times'
    | 'ended',
  words: string,
  dark = false
): Story => ({
  globals: dark ? DARK : SMALL,
  args: { state },
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(canvas.getByText(words)).toBeVisible();
    await expect(canvas.queryByRole('textbox')).toBeNull();
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(
      canvas.getByRole('link', { name: /Back to the page/ })
    ).toHaveAttribute('href', '/');
    const retry = canvas.queryByRole('link', { name: 'Try again' });
    if (state === 'busy') {
      await expect(retry).toHaveAttribute('href', '/buy/b1');
    } else {
      await expect(retry).toBeNull();
    }
  },
});

export const BuySoldOut = closedStory(
  'sold-out',
  `Sold out. ${SELLER} hasn’t added more yet.`
);
export const BuyNotOnSale = closedStory(
  'not-on-sale',
  'Not on sale right now.',
  true
);
export const BuyNotTakingOrders = closedStory(
  'not-taking-orders',
  'Not taking orders right now.'
);
export const BuyBusy = closedStory(
  'busy',
  'Lots of people are buying right now. Try again in a minute.',
  true
);
export const BuyNotSoldHere = closedStory(
  'not-sold-here',
  'Not sold where you are.'
);

/** A booking with no free time left to pick (ui#194). */
export const BuyNoTimes = closedStory(
  'no-times',
  'No free times right now. Check back soon.'
);

/** A booking or event whose time has passed (ui#194). */
export const BuyEnded = closedStory(
  'ended',
  'This has already happened.',
  true
);

/**
 * Every state side by side, so each one is seen in dark on a computer and
 * right to left on a phone: open, refused, and each closed state.
 */
const everyState = (globals: Story['globals']): Story => ({
  globals,
  render: (args) => (
    <div className="flex flex-col gap-10">
      <BuySummary {...args} {...FULL} headingAs="h2" />
      <BuySummary
        {...args}
        headingAs="h2"
        invalid={{ email: true }}
        values={{ name: 'Mia', email: 'mia@' }}
      />
      {BUY_SUMMARY_STATES.filter((state) => state !== 'open').map((state) => (
        <BuySummary key={state} {...args} headingAs="h2" state={state} />
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvasElement.querySelectorAll('[data-checkout="buy"]')
    ).toHaveLength(BUY_SUMMARY_STATES.length + 1);
    await expect(
      canvas.getAllByRole('button', { name: 'Continue to payment' })
    ).toHaveLength(2);
    await expect(
      canvasElement.querySelector('input[type="email"][aria-invalid="true"]')
    ).toBeVisible();
    for (const words of [
      `Sold out. ${SELLER} hasn’t added more yet.`,
      'Not on sale right now.',
      'Not taking orders right now.',
      'Lots of people are buying right now. Try again in a minute.',
      'Not sold where you are.',
      'No free times right now. Check back soon.',
      'This has already happened.',
    ])
      await expect(canvas.getByText(words)).toBeVisible();
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth
    );
  },
});

export const BuyEveryStateDesktopDark = everyState({
  ...onScreen('desktop'),
  theme: 'dark',
});
export const BuyEveryStateRightToLeft = everyState({
  ...SMALL,
  direction: 'rtl',
});

/** The order page while the payment is confirmed: it refreshes by itself. */
export const OrderConfirming: Story = {
  globals: SMALL,
  render: () => (
    <OrderSummary
      title={PRODUCT.title}
      image={PRODUCT.image}
      seller={SELLER}
      price={PRODUCT.price}
      state="confirming"
      downloads={[{ name: 'Weeknight dinners.pdf', href: '/files/d1' }]}
      backHref="/"
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: 'Confirming your payment' })
    ).toBeVisible();
    // No download until it's paid.
    await expect(canvas.queryByRole('link', { name: /^Download/ })).toBeNull();
  },
};

/** The order page once paid: the download, "Sold by" and the consent line. */
const orderPaid = (dark: boolean): Story => ({
  globals: dark ? DARK : SMALL,
  render: () => (
    <OrderSummary
      title={PRODUCT.title}
      image={PRODUCT.image}
      seller={SELLER}
      price={PRODUCT.price}
      state="paid"
      downloads={[{ name: 'Weeknight dinners.pdf', href: '/files/d1' }]}
      consentLine="You asked for the download to start now, so the 14-day right to cancel ended when it started."
      backHref="/"
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: 'Thanks for your order' })
    ).toBeVisible();
    await expect(canvas.getByText(`Sold by ${SELLER}`)).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Download Weeknight dinners.pdf' })
    ).toHaveAttribute('href', '/files/d1');
    await expect(canvas.getByText(/right to cancel ended/)).toBeVisible();
  },
});

export const OrderPaid = orderPaid(false);
export const OrderPaidDark = orderPaid(true);

/**
 * What an order gives, in each kind: a file in two versions, a private
 * link, a licence key and a message. Example names and keys only.
 */
const ORDER_DELIVERIES: OrderDelivery[] = [
  {
    kind: 'file',
    name: 'Weeknight dinners v1.pdf',
    size: '10 MB',
    version: '1.0',
    versionDate: '2026-03-01',
    action: '/order',
    fields: { file: 'f1' },
  },
  {
    kind: 'file',
    name: 'Weeknight dinners v2.pdf',
    size: '12 MB',
    version: '2.0',
    versionDate: '2026-11-20',
    notes: 'Twenty new recipes and **a meal planner**.',
    action: '/order',
    fields: { file: 'f2' },
  },
  {
    kind: 'file',
    name: 'Shopping lists.zip',
    size: '2 MB',
    version: '2.0',
    versionDate: '2026-11-20',
    action: '/order',
    fields: { file: 'f3' },
  },
  { kind: 'link', title: 'Members’ kitchen', href: 'https://example.com/join' },
  {
    kind: 'key',
    title: 'Meal planner app',
    key: 'EXAMPLE-1234-ABCD-5678',
    activations: 'Works on 3 devices',
  },
  {
    kind: 'message',
    title: 'From Desi Origins',
    text: 'Start with the *soups*: they keep for a week.',
  },
];

/** An order with everything, as the app would pass it. */
const ORDER = {
  title: PRODUCT.title,
  image: PRODUCT.image,
  seller: SELLER,
  price: PRODUCT.price,
  deliveries: ORDER_DELIVERIES,
  invoiceHref: '/order/invoice',
  backHref: '/',
};

/** Checks the parts every full order page has, on any screen. */
async function expectFullOrder(
  canvas: Parameters<NonNullable<Story['play']>>[0]['canvas'],
  canvasElement: HTMLElement
) {
  await expectNoScript(canvasElement);
  await expect(
    canvas.getByRole('heading', { level: 2, name: 'What you bought' })
  ).toBeVisible();
  // Each file is a form that posts to the page, with a submit button.
  const forms = canvasElement.querySelectorAll('form');
  await expect(forms).toHaveLength(3);
  for (const form of forms) {
    await expect(form).toHaveAttribute('method', 'post');
    await expect(form).toHaveAttribute('action', '/order');
  }
  for (const button of canvasElement.querySelectorAll('button')) {
    await expect(button).toHaveAttribute('type', 'submit');
  }
  // The newest version first, marked Latest once.
  const versions = [
    ...canvasElement.querySelectorAll('[data-order-version]'),
  ].map((group) => group.getAttribute('data-order-version'));
  await expect(versions).toEqual(['2.0', '1.0']);
  await expect(canvas.getAllByText('Latest')).toHaveLength(1);
  await expect(
    canvas.getByRole('button', { name: 'Download Weeknight dinners v2.pdf' })
  ).toBeVisible();
  await expect(canvas.getByText('a meal planner')).toBeVisible();
  await expect(
    canvas.getByRole('link', { name: 'Open Members’ kitchen' })
  ).toHaveAttribute('href', 'https://example.com/join');
  const key = canvas.getByText('EXAMPLE-1234-ABCD-5678');
  await expect(key.tagName).toBe('CODE');
  await expect(getComputedStyle(key).userSelect).toBe('all');
  await expect(canvas.getByText('soups')).toBeVisible();
  await expect(
    canvas.getByRole('link', { name: 'Download the invoice' })
  ).toHaveAttribute('href', '/order/invoice');
  // Nothing runs off the side.
  await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
    canvasElement.clientWidth
  );
  // Every button is big enough to tap.
  for (const press of canvasElement.querySelectorAll<HTMLElement>(
    '[data-part="button"]'
  )) {
    await expect(press.getBoundingClientRect().height).toBeGreaterThanOrEqual(
      44
    );
  }
}

/** The whole order page: two versions, a link, a key and a message. */
const fullOrder = (
  screen: 'small' | 'tablet' | 'desktop',
  dark = false
): Story => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  render: () => <OrderSummary {...ORDER} />,
  play: async ({ canvas, canvasElement }) =>
    expectFullOrder(canvas, canvasElement),
});

export const OrderEverything = fullOrder('small');
export const OrderEverythingDark = fullOrder('small', true);
export const OrderEverythingTablet = fullOrder('tablet');
export const OrderEverythingDesktop = fullOrder('desktop', true);

/** A creator's own theme on the order page. */
export const OrderCustomTheme: Story = {
  globals: { ...SMALL, theme: 'custom' },
  render: () => <OrderSummary {...ORDER} />,
  play: async ({ canvas, canvasElement }) =>
    expectFullOrder(canvas, canvasElement),
};

/** Right to left: the order page starts from the right. */
export const OrderRightToLeft: Story = {
  globals: { ...SMALL, direction: 'rtl' },
  render: () => <OrderSummary {...ORDER} />,
  play: async ({ canvas, canvasElement }) => {
    await expectFullOrder(canvas, canvasElement);
    const section = canvasElement.querySelector<HTMLElement>(
      '[data-checkout="order"]'
    )!;
    await expect(getComputedStyle(section).direction).toBe('rtl');
  },
};

/** Downloads are counted: how many are left. */
export const OrderDownloadsLeft: Story = {
  globals: SMALL,
  render: () => <OrderSummary {...ORDER} downloadsLeft={3} />,
  play: async ({ canvas, canvasElement }) => {
    await expectFullOrder(canvas, canvasElement);
    await expect(canvas.getByText('Downloads left: 3')).toBeVisible();
  },
};

/** Every download used: no files, but the link, key and message stay. */
export const OrderDownloadsUsed: Story = {
  globals: SMALL,
  render: () => <OrderSummary {...ORDER} downloadsLeft={0} />,
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByText(
        'You’ve used every download. Ask the seller if you need it again.'
      )
    ).toBeVisible();
    await expect(canvasElement.querySelector('form')).toBeNull();
    await expect(canvas.getByText('EXAMPLE-1234-ABCD-5678')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Open Members’ kitchen' })
    ).toBeVisible();
  },
};

/** A refunded order: said plainly, nothing to download, the invoice kept. */
const refundedOrder = (dark: boolean): Story => ({
  globals: dark ? DARK : SMALL,
  render: () => (
    <OrderSummary
      {...ORDER}
      state="refunded"
      consentLine="You asked for the download to start now."
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'This order was refunded' })
    ).toBeVisible();
    await expect(
      canvas.getByText('The money went back to how you paid.')
    ).toBeVisible();
    await expect(canvasElement.querySelector('[data-order-items]')).toBeNull();
    await expect(canvasElement.querySelector('form')).toBeNull();
    await expect(canvas.queryByText(/Your receipt/)).toBeNull();
    await expect(canvas.queryByText(/start now/)).toBeNull();
    await expect(
      canvas.getByRole('link', { name: 'Download the invoice' })
    ).toBeVisible();
  },
});

export const OrderRefunded = refundedOrder(false);
export const OrderRefundedDark = refundedOrder(true);

/** The longest words: every line wraps inside a phone. */
export const OrderLongest: Story = {
  globals: SMALL,
  render: () => (
    <OrderSummary
      {...ORDER}
      title="The complete weeknight dinners collection: 120 recipes, shopping lists and a meal planner for every season"
      seller="Desi Origins Kitchen and Supper Club of Northern California"
      deliveries={[
        {
          kind: 'file',
          name: 'Theweeknightdinnerscollectioncompleteeditionwithplanner.pdf',
          size: '1.2 GB',
          version: '12.4.1-beta.3+build.20261120',
          versionDate: '2026-11-20',
          notes:
            'Everything from the first edition, rewritten, with photographs for each step and a printable planner for the whole year.',
          action: '/order',
        },
        {
          kind: 'key',
          key: 'EXAMPLE-ABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789-ABCDEFGHIJKLMNOP',
          activations:
            'Works on 3 devices at a time. Sign out on one to use it on another.',
        },
        {
          kind: 'link',
          title: 'orders-and-members@desiorigins.example',
          href: 'https://example.com/join',
        },
      ]}
      downloadsLeft={12}
    />
  ),
  play: async ({ canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth
    );
    const column = canvasElement
      .querySelector('[data-checkout="order"]')!
      .getBoundingClientRect();
    for (const part of canvasElement.querySelectorAll(
      '[data-checkout="order"] *'
    )) {
      const box = part.getBoundingClientRect();
      if (box.width === 0) continue;
      await expect(box.right).toBeLessThanOrEqual(column.right + 1);
    }
  },
};

/** The order page in every look, light and dark. */
export const OrderEveryLook: Story = {
  globals: onScreen('desktop'),
  render: () => (
    <div className="grid gap-4 sm:grid-cols-2">
      {SITE_LOOK_NAMES.flatMap((name) =>
        (['light', 'dark'] as const).map((scheme) => (
          <CreatorTheme
            key={`${name}-${scheme}`}
            theme={lookTheme(name, 'auto')}
            scheme={scheme}
            data-version={`${name}-${scheme}`}
            className="p-5"
          >
            <OrderSummary {...ORDER} headingAs="h2" />
          </CreatorTheme>
        ))
      )}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getAllByRole('heading', { level: 3, name: 'What you bought' })
    ).toHaveLength(SITE_LOOK_NAMES.length * 2);
    await expect(canvasElement.querySelectorAll('form')).toHaveLength(
      SITE_LOOK_NAMES.length * 2 * 3
    );
  },
};

const BUY_STATES: SellState[] = [
  'idle',
  'sold_out',
  'unavailable',
  'not_taking_orders',
];

/** The buy link on a creator's page, in every state. */
const buyLinks = (dark: boolean): Story => ({
  globals: dark ? DARK : SMALL,
  render: () => (
    <div className="flex flex-col gap-3">
      {BUY_STATES.map((state) => (
        <BuyLink key={state} href="/buy/b1" state={state}>
          Buy
        </BuyLink>
      ))}
      <BuyLink href="/buy/b1" waiting>
        Pick a time
      </BuyLink>
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    const links = canvas.getAllByRole('link');
    await expect(links).toHaveLength(1);
    await expect(links[0]).toHaveAttribute('href', '/buy/b1');
    await expect(canvasElement.querySelector('[type="button"]')).toBeNull();
    for (const words of [
      'Sold out',
      'Not on sale right now',
      'Not taking orders right now',
      'Pick a time',
    ]) {
      await expect(canvas.getByText(words)).toBeVisible();
    }
  },
});

export const BuyLinkStates = buyLinks(false);
export const BuyLinkStatesDark = buyLinks(true);

/**
 * What a sale splits into, for the creator. Example numbers only: the app
 * passes kit's feeSplit output, worked out from Levuche's fee rule.
 */
export const Split: Story = {
  globals: SMALL,
  render: () => (
    <div className="flex flex-col gap-6">
      <SaleSplit
        locale="en"
        split={{
          // Example numbers only.
          currency: 'usd',
          free: false,
          buyerPays: 900,
          fee: 45,
          stripeFee: 56,
          creatorGets: 799,
        }}
      />
      <SaleSplit
        locale="en"
        split={{
          currency: 'usd',
          free: true,
          buyerPays: 0,
          fee: 0,
          stripeFee: 0,
          creatorGets: 0,
        }}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const [split] = canvasElement.querySelectorAll('dl[data-sale-split]');
    const lines = [...split.querySelectorAll('[data-line]')].map((line) =>
      line.textContent?.replace(/\s+/g, ' ')
    );
    await expect(lines).toEqual([
      'Buyer pays$9.00',
      'Levuche fee−$0.45',
      'Stripe’s card fee, about−$0.56',
      'You get about$7.99',
    ]);
    await expect(canvas.getByText('Free. No fee.')).toBeVisible();
  },
};

/** The same split in the dark, as the app's own screens show it. */
export const SplitDark: Story = { ...Split, globals: DARK };

/*
 * A free product's page (ui#192): the lead magnet's "Get it free" link lands
 * here. "Free" in place of the price, no refunds, the fan's email, an
 * optional box for the creator's news, and a box only bots fill in.
 */
const CLAIM = {
  ...PRODUCT,
  title: 'The origin story checklist',
  detail: 'One page, PDF',
  mode: 'claim',
  smallPrint: 'Levuche runs this page for the seller.',
  honeypot: 'website',
  newsConsent: true,
  action: '/claim/guide',
} as const;

const claimStory = (globals: Story['globals']): Story => ({
  globals,
  render: (args) => <BuySummary {...args} {...CLAIM} />,
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    const page = canvasElement.querySelector<HTMLElement>(
      '[data-buy-mode="claim"]'
    )!;
    await expect(page).not.toBeNull();
    await expect(page.querySelector('[data-price]')).toHaveTextContent('Free');
    await expect(canvas.queryByText('$9')).toBeNull();
    await expect(page).not.toHaveTextContent(/payment/i);
    await expect(canvas.queryByRole('spinbutton')).toBeNull();
    await expect(canvas.queryByRole('heading', { name: 'Refunds' })).toBeNull();
    await expect(page).toHaveTextContent(
      `By getting it, you agree to ${SELLER}’s Terms.`
    );
    const email = canvas.getByRole('textbox', { name: 'Your email' });
    await expect(email).toHaveAccessibleDescription('We’ll send it here.');
    // The news box starts unticked and isn't needed to continue.
    const news = canvas.getByRole('checkbox', {
      name: `Send me news from ${SELLER}.`,
    });
    await expect(news).not.toBeChecked();
    await expect(news).not.toBeRequired();
    // The bots' box: nobody sees it, and the keyboard skips it.
    const trap = page.querySelector<HTMLElement>('[data-honeypot]')!;
    await expect(trap).toHaveAttribute('aria-hidden', 'true');
    await expect(trap.querySelector('input')).toHaveAttribute('tabindex', '-1');
    await expect(canvas.queryByRole('textbox', { name: /empty/ })).toBeNull();
    const get = canvas.getByRole('button', { name: 'Get it free' });
    await expectTapSize(get, 'get it free button');
    await expect(get.closest('form')).toHaveAttribute('action', '/claim/guide');
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.clientWidth
    );
  },
});

export const Claim = claimStory(SMALL);
export const ClaimDark = claimStory(DARK);
export const ClaimRightToLeft = claimStory({ ...SMALL, direction: 'rtl' });
export const ClaimDesktop = claimStory(onScreen('desktop'));

/** After a free claim: the link went to the fan's email. */
const checkEmailStory = (globals: Story['globals']): Story => ({
  globals,
  render: () => (
    <OrderSummary
      title={CLAIM.title}
      seller={SELLER}
      state="check-email"
      backHref="/"
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoScript(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Check your email' })
    ).toBeVisible();
    await expect(
      canvas.getByText(
        `We sent you a link to ${CLAIM.title}. It can take a minute to arrive.`
      )
    ).toBeVisible();
    await expect(canvasElement.querySelector('[data-order-items]')).toBeNull();
    await expect(
      canvas.queryByRole('link', { name: 'Download the invoice' })
    ).toBeNull();
  },
});

export const CheckYourEmail = checkEmailStory(SMALL);
export const CheckYourEmailDark = checkEmailStory(DARK);

/** Both pages in the page's language: every word follows it. */
const languageStory = (language: PageLanguage): Story => ({
  name: `In ${LANGUAGES[language].title}`,
  globals: { ...SMALL, language },
  render: (args) => (
    <div className="flex flex-col gap-10">
      <BuySummary
        {...args}
        {...FULL}
        headingAs="h2"
        euConsent="Start my download now."
      />
      <BuySummary
        {...args}
        headingAs="h2"
        price={undefined}
        amount={PAY_WHAT_YOU_WANT.usd}
        invalid={{ amount: 'too-low' }}
      />
      <BuySummary {...args} headingAs="h2" state="sold-out" />
      <OrderSummary
        title={PRODUCT.title}
        seller={SELLER}
        headingAs="h2"
        downloads={[{ name: 'Weeknight dinners.pdf', href: '/files/d1' }]}
        deliveries={ORDER_DELIVERIES}
        downloadsLeft={3}
        invoiceHref="/order/invoice"
        backHref="/"
      />
      <OrderSummary
        title={PRODUCT.title}
        seller={SELLER}
        headingAs="h2"
        state="refunded"
      />
      <BuySummary {...args} headingAs="h2" mode="claim" newsConsent />
      <OrderSummary
        title={PRODUCT.title}
        seller={SELLER}
        headingAs="h2"
        state="check-email"
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const buy = LANGUAGES[language].words.buySummary;
    const order = LANGUAGES[language].words.orderSummary;
    const fill = (words: string, values: Record<string, string>) =>
      words.replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all);
    // A free product's page, and the page after it (ui#192).
    await expect(canvas.getByRole('button', { name: buy.claim })).toBeVisible();
    await expect(canvas.getByText(buy.free)).toBeVisible();
    await expect(canvas.getByText(buy.claimEmailHint)).toBeVisible();
    await expect(
      canvas.getByRole('checkbox', {
        name: fill(buy.newsConsent, { seller: SELLER }),
      })
    ).not.toBeChecked();
    await expect(
      canvas.getByRole('heading', { name: order.checkEmail })
    ).toBeVisible();
    await expect(
      canvas.getByText(fill(order.checkEmailHint, { title: PRODUCT.title }))
    ).toBeVisible();
    await expect(
      canvas.getAllByRole('button', { name: buy.continue })
    ).toHaveLength(2);
    await expect(
      canvas.getByRole('spinbutton', {
        name: fill(buy.amount, { currency: 'USD' }),
      })
    ).toBeVisible();
    await expect(
      canvas.getByText(fill(buy.amountTooLow, { minimum: '$5.00' }))
    ).toBeVisible();
    await expect(
      canvas.getAllByRole('textbox', { name: buy.name })[0]
    ).toBeVisible();
    await expect(
      canvas.getAllByRole('textbox', { name: buy.email })[0]
    ).toBeVisible();
    await expect(
      canvas.getAllByRole('link', { name: buy.termsLink })[0]
    ).toBeVisible();
    await expect(
      canvas.getByText(fill(buy.soldOut, { seller: SELLER }))
    ).toBeVisible();
    await expect(canvas.getByText(buy.taxAdded)).toBeVisible();
    await expect(
      canvas.getByText(fill(buy.refundWindow, { days: '14' }))
    ).toBeVisible();
    await expect(
      canvas.getByRole('navigation', { name: buy.policies })
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: order.thanks })
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', {
        name: fill(order.download, { name: 'Weeknight dinners.pdf' }),
      })
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: order.items })
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', {
        name: fill(order.download, { name: 'Weeknight dinners v2.pdf' }),
      })
    ).toBeVisible();
    await expect(
      canvas.getByText(fill(order.downloadsLeft, { n: '3' }))
    ).toBeVisible();
    await expect(canvas.getByText(order.latest)).toBeVisible();
    await expect(
      canvas.getByRole('link', {
        name: fill(order.open, { title: 'Members’ kitchen' }),
      })
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: order.invoice })
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: order.refunded })
    ).toBeVisible();
  },
});

export const English = languageStory('en');
export const Hindi = languageStory('hi');
export const Spanish = languageStory('es');
export const German = languageStory('de');
export const French = languageStory('fr');
export const Portuguese = languageStory('pt');
