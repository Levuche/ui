import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import {
  AccessRequest,
  BuyerAccount,
  MembersArea,
  SubscriptionManage,
  noScriptProblems,
  type AccessRequestState,
  type Purchase,
  type SubscriptionStatus,
} from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen, type ScreenName } from './screens';

/*
 * The buyer's own area on the creator's address (ui#200): signing in with
 * an emailed link, what they bought here, their membership and the
 * members-only page. None runs a script: each step is a link or a small
 * form that posts to the app. Every state, on the narrowest phone and a
 * desktop, light and dark.
 */

const SELLER = 'Asha’s Kitchen';
const EMAIL = 'asha@example.com';

/** No script anywhere, and nothing that waits for one. */
async function expectNothingDead(root: HTMLElement) {
  await expect(root.querySelector('script')).toBeNull();
  await expect(noScriptProblems(root.innerHTML)).toEqual([]);
}

/** Every form posts to a path on this site. */
async function expectPlainForms(root: HTMLElement) {
  for (const form of root.querySelectorAll('form')) {
    await expect(form.getAttribute('method')).toMatch(/^(post|get)$/);
    await expect(form.getAttribute('action')).toMatch(/^\/[^/\\]/);
  }
}

/** Nothing runs wider than the screen. */
async function expectNoSideScroll(root: HTMLElement) {
  const page = root.querySelector<HTMLElement>('[data-buyer]')!;
  await expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth + 1);
}

/** Every button and link is big enough to tap. */
async function expectTappable(root: HTMLElement) {
  for (const el of root.querySelectorAll<HTMLElement>('a, button'))
    await expectTapSize(el, el.textContent ?? 'control');
}

async function expectBuyerPage(root: HTMLElement) {
  await expectPlainForms(root);
  await expectTappable(root);
  await expectNoSideScroll(root);
  await expectNothingDead(root);
}

const globalsFor = (screen: ScreenName, dark = false) => ({
  ...onScreen(screen),
  ...(dark ? { theme: 'dark' } : {}),
});

const meta = {
  title: 'Selling/Buyer area',
  component: AccessRequest,
  args: {
    seller: SELLER,
    action: '/account/sign-in',
    continueAction: '/account/sign-in/continue',
    continueFields: { token: 'sample' },
    anotherHref: '/account/sign-in',
    backHref: '/',
  },
} satisfies Meta<typeof AccessRequest>;

export default meta;
type Story = StoryObj<typeof meta>;

/* Signing in */

const accessStory = (
  state: AccessRequestState,
  screen: ScreenName = 'small',
  dark = false
): Story => ({
  globals: globalsFor(screen, dark),
  args: { state, email: state === 'form' ? undefined : EMAIL },
  play: async ({ canvas, canvasElement }) => {
    const page = canvasElement.querySelector('[data-buyer="access"]')!;
    await expect(page).toHaveAttribute('data-access-state', state);
    if (state === 'form' || state === 'expired') {
      const box = canvas.getByLabelText('Your email');
      await expect(box).toHaveAttribute('type', 'email');
      await expect(box).toBeRequired();
      const send = canvas.getByRole('button', { name: 'Email me a link' });
      await expect(send.closest('form')).toHaveAttribute(
        'action',
        '/account/sign-in'
      );
    }
    if (state === 'busy') {
      const send = canvas.getByRole('button', { name: 'Sending your link' });
      await expect(send).toBeDisabled();
      await expect(send).toHaveAttribute('aria-busy', 'true');
    }
    if (state === 'sent') {
      await expect(canvas.getByText(EMAIL)).toBeVisible();
      await expect(canvas.queryByRole('textbox')).toBeNull();
    }
    if (state === 'landing') {
      const go = canvas.getByRole('button', { name: 'Continue' });
      await expect(go.closest('form')).toHaveAttribute(
        'action',
        '/account/sign-in/continue'
      );
    }
    await expectBuyerPage(canvasElement);
  },
});

export const SignIn = accessStory('form');
export const SignInDark = accessStory('form', 'small', true);
export const SignInDesktop = accessStory('form', 'desktop');
export const SignInBusy = accessStory('busy');
export const SignInSent = accessStory('sent');
export const SignInSentDesktop = accessStory('sent', 'desktop', true);
export const SignInLanding = accessStory('landing');
export const SignInExpired = accessStory('expired');
export const SignInBusyDesktop = accessStory('busy', 'desktop');
export const SignInLandingDesktop = accessStory('landing', 'desktop', true);
export const SignInExpiredDesktop = accessStory('expired', 'desktop');

/** A bad email says what to fix under the box, and keeps what was typed. */
export const SignInBadEmail: Story = {
  globals: globalsFor('small'),
  args: { state: 'form', email: 'asha@', invalid: true },
  play: async ({ canvas, canvasElement }) => {
    const box = canvas.getByLabelText('Your email');
    await expect(box).toHaveAttribute('aria-invalid', 'true');
    await expect(box).toHaveValue('asha@');
    await expect(
      canvas.getByText('Enter an email like name@example.com.')
    ).toBeVisible();
    await expectBuyerPage(canvasElement);
  },
};

/** A long seller name and email wrap on the narrowest phone. */
export const SignInLongest: Story = {
  globals: globalsFor('small'),
  args: {
    state: 'sent',
    seller:
      'The Grand Old Spice Merchants of the Malabar Coast and Their Many Cousins',
    email:
      'someone.with.a.very.long.address.indeed.for.testing@a-long-domain-name.example',
  },
  play: async ({ canvasElement }) => expectNoSideScroll(canvasElement),
};

/** Right to left: the page reads from the right, nothing scrolls. */
export const SignInRightToLeft: Story = {
  globals: { ...globalsFor('small'), direction: 'rtl' },
  args: { state: 'form' },
  play: async ({ canvasElement }) => {
    const page = canvasElement.querySelector<HTMLElement>('[data-buyer]')!;
    await expect(getComputedStyle(page).direction).toBe('rtl');
    await expectNoSideScroll(canvasElement);
  },
};

/* What they bought */

const PURCHASES: Purchase[] = [
  {
    title: 'Spice chart and recipe cards',
    kind: 'download',
    bought: '2026-11-02',
    href: '/account/orders/o1',
  },
  {
    title: 'Supporter',
    kind: 'membership',
    state: 'payment-failed',
    detail: 'Monthly',
    href: '/account/membership',
  },
  {
    title: 'Spice blending at home',
    kind: 'course',
    state: 'active',
    bought: '2026-09-18',
    href: '/learn/spice',
  },
  {
    title: 'One to one call',
    kind: 'booking',
    state: 'upcoming',
    on: '2027-01-12',
    detail: 'Tuesday, 10:00',
    href: '/account/bookings/b1',
  },
  {
    title: 'Diwali sweets box',
    kind: 'download',
    state: 'refunded',
    bought: '2026-10-20',
  },
];

type AccountStory = StoryObj<typeof BuyerAccount>;

const ACCOUNT = {
  seller: SELLER,
  email: EMAIL,
  purchases: PURCHASES,
  signOutAction: '/account/sign-out',
  backHref: '/',
};

const accountStory = (screen: ScreenName, dark = false): AccountStory => ({
  globals: globalsFor(screen, dark),
  render: () => <BuyerAccount {...ACCOUNT} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('heading', { name: `Your purchases from ${SELLER}` })
    ).toBeVisible();
    await expect(canvas.getByText('Payment failed')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Go to the course' })
    ).toHaveAttribute('href', '/learn/spice');
    await expect(canvas.getByText('January 12, 2027')).toBeVisible();
    const out = canvas.getByRole('button', { name: 'Sign out' });
    await expect(out.closest('form')).toHaveAttribute(
      'action',
      '/account/sign-out'
    );
    await expectBuyerPage(canvasElement);
  },
});

export const Purchases = accountStory('small');
export const PurchasesDark = accountStory('small', true);
export const PurchasesTablet = accountStory('tablet');
export const PurchasesDesktop = accountStory('desktop', true);

/** Nothing bought with this email yet. */
export const PurchasesEmpty: AccountStory = {
  globals: globalsFor('small'),
  render: () => <BuyerAccount {...ACCOUNT} purchases={[]} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText(/Nothing here yet/)).toBeVisible();
    await expectBuyerPage(canvasElement);
  },
};

/** Long names wrap on the narrowest phone. */
export const PurchasesLongest: AccountStory = {
  globals: globalsFor('small'),
  render: () => (
    <BuyerAccount
      {...ACCOUNT}
      seller="The Grand Old Spice Merchants of the Malabar Coast"
      email="someone.with.a.very.long.address@a-long-domain-name.example"
      purchases={[
        {
          title:
            'The complete home cook’s guide to blending, roasting and keeping your own spices for a whole year',
          kind: 'course',
          state: 'ending',
          on: '2027-12-31',
          detail: 'Yearly, with the live sessions and every recipe card',
          href: '/learn/spice',
        },
      ]}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expectNoSideScroll(canvasElement);
    // The title keeps the row's width: the state is beside the kind (#560).
    const title = canvas
      .getByRole('heading', { name: /^The complete home cook/ })
      .getBoundingClientRect();
    const row = canvasElement
      .querySelector('[data-purchase-kind]')!
      .getBoundingClientRect();
    const state = canvasElement
      .querySelector('[data-state="ending"]')!
      .getBoundingClientRect();
    await expect(title.width).toBeGreaterThan(row.width * 0.75);
    await expect(state.bottom).toBeLessThanOrEqual(title.top);
    await expect(state.right).toBeLessThanOrEqual(row.right);
  },
};

/* Managing a membership */

type MembershipStory = StoryObj<typeof SubscriptionManage>;

const MEMBERSHIP = {
  tier: 'Supporter',
  trialEnds: '2026-12-28',
  endsOn: '2027-01-14',
  nextCharge: { amount: '₹299', date: '2027-01-14' },
  payHref: '/account/membership/pay',
  cancel: { action: '/account/membership/cancel', fields: { sub: 'sample' } },
  keep: { action: '/account/membership/keep', fields: { sub: 'sample' } },
  switchTiers: [
    {
      tier: 'Patron',
      detail: '₹999 a month',
      action: '/account/membership/switch',
      fields: { to: 'patron' },
    },
  ],
  rejoinHref: '/join',
  backHref: '/account',
};

const membershipStory = (
  status: SubscriptionStatus,
  screen: ScreenName = 'small',
  dark = false
): MembershipStory => ({
  globals: globalsFor(screen, dark),
  render: () => <SubscriptionManage {...MEMBERSHIP} status={status} />,
  play: async ({ canvas, canvasElement }) => {
    const page = canvasElement.querySelector('[data-buyer="membership"]')!;
    await expect(page).toHaveAttribute('data-membership-status', status);
    await expect(canvas.getByText('Supporter')).toBeVisible();
    if (status === 'active' || status === 'trial') {
      await expect(
        canvas.getByRole('button', { name: 'Cancel at the end of this period' })
      ).toBeVisible();
      await expect(
        canvas.getByRole('button', { name: 'Switch to Patron' })
      ).toBeVisible();
    }
    if (status === 'payment-failed') {
      await expect(
        canvas.getByRole('link', { name: 'Pay now' })
      ).toHaveAttribute('href', '/account/membership/pay');
    }
    if (status === 'ending') {
      await expect(
        canvas.getByRole('button', { name: 'Keep my membership' })
      ).toBeVisible();
      await expect(canvas.queryByRole('button', { name: /Cancel/ })).toBeNull();
    }
    if (status === 'ended') {
      await expect(
        canvas.getByRole('link', { name: 'Join again' })
      ).toHaveAttribute('href', '/join');
    }
    await expectBuyerPage(canvasElement);
  },
});

export const Membership = membershipStory('active');
export const MembershipDark = membershipStory('active', 'small', true);
export const MembershipDesktop = membershipStory('active', 'desktop');
export const MembershipTrial = membershipStory('trial');
export const MembershipPaymentFailed = membershipStory('payment-failed');
export const MembershipPaymentFailedDark = membershipStory(
  'payment-failed',
  'desktop',
  true
);
export const MembershipEnding = membershipStory('ending');
export const MembershipEnded = membershipStory('ended');
export const MembershipTrialDesktop = membershipStory('trial', 'desktop');
export const MembershipEndingDesktop = membershipStory(
  'ending',
  'desktop',
  true
);
export const MembershipEndedDesktop = membershipStory('ended', 'desktop');

/** Switching: what's charged today, before the buyer confirms. */
const previewStory = (screen: ScreenName, dark = false): MembershipStory => ({
  globals: globalsFor(screen, dark),
  render: () => (
    <SubscriptionManage
      {...MEMBERSHIP}
      preview={{
        tier: 'Patron',
        today: '₹700',
        then: '₹999 a month',
        from: '2027-01-14',
        action: '/account/membership/switch/confirm',
        fields: { to: 'patron' },
        backHref: '/account/membership',
      }}
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Switch to Patron?' })
    ).toBeVisible();
    await expect(canvas.getByText('₹700')).toBeVisible();
    const confirm = canvas.getByRole('button', { name: 'Switch to Patron' });
    await expect(confirm.closest('form')).toHaveAttribute(
      'action',
      '/account/membership/switch/confirm'
    );
    await expect(
      canvas.getByRole('link', { name: /Keep Supporter/ })
    ).toBeVisible();
    await expectBuyerPage(canvasElement);
  },
});

export const MembershipSwitchPreview = previewStory('small');
export const MembershipSwitchPreviewDesktop = previewStory('desktop', true);

/** Long tier names wrap on the narrowest phone. */
export const MembershipLongest: MembershipStory = {
  globals: globalsFor('small'),
  render: () => (
    <SubscriptionManage
      {...MEMBERSHIP}
      tier="Founding supporter with the yearly box and every live class"
      switchTiers={[
        {
          tier: 'Patron of the kitchen with a monthly call and early recipes',
          detail: '₹9,999 a year, billed once, with the shipping included',
          action: '/account/membership/switch',
        },
      ]}
    />
  ),
  play: async ({ canvasElement }) => expectNoSideScroll(canvasElement),
};

/* Members only */

type MembersStory = StoryObj<typeof MembersArea>;

const membersStory = (screen: ScreenName, dark = false): MembersStory => ({
  globals: globalsFor(screen, dark),
  render: () => (
    <MembersArea
      tier="Supporter"
      communityHref="https://chat.example/kitchen"
      manageHref="/account/membership"
    >
      <p className="m-0">
        This month: a new blend every week, and the recording of the live class.
      </p>
    </MembersArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Members area' })
    ).toBeVisible();
    await expect(canvas.getByText('Your plan: Supporter')).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Join the community' })
    ).toHaveAttribute('href', 'https://chat.example/kitchen');
    await expect(
      canvas.getByRole('link', { name: 'Manage your membership' })
    ).toHaveAttribute('href', '/account/membership');
    await expectBuyerPage(canvasElement);
  },
});

export const Members = membersStory('small');
export const MembersDark = membersStory('small', true);
export const MembersDesktop = membersStory('desktop');

/** Without a community, just the sections and the way to manage. */
export const MembersNoCommunity: MembersStory = {
  globals: globalsFor('small'),
  render: () => (
    <MembersArea title="Inside the kitchen" manageHref="/account/membership">
      <p className="m-0">Members only.</p>
    </MembersArea>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('heading', { name: 'Inside the kitchen' })
    ).toBeVisible();
    await expect(
      canvas.queryByRole('link', { name: 'Join the community' })
    ).toBeNull();
    await expectBuyerPage(canvasElement);
  },
};
