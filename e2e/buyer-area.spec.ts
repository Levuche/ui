import { expect, test } from '@playwright/test';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ACCESS_REQUEST_STATES,
  AccessRequest,
  BuyerAccount,
  MembersArea,
  PURCHASE_STATES,
  SUBSCRIPTION_STATUSES,
  SubscriptionManage,
  cleanPurchases,
  noScriptProblems,
} from '../src';

/*
 * The buyer's own area (ui#200): signing in with an emailed link, their
 * purchases, managing a membership and the members-only page, drawn as a
 * creator's page draws them: plain HTML, no script. No browser.
 */

const html = (type: never, props: Record<string, unknown>, child?: ReactNode) =>
  renderToStaticMarkup(createElement(type, props as never, child)).replaceAll(
    '<!-- -->',
    ''
  );

/** Every form posts or gets to a same-site path, and nothing needs script. */
function expectPlainForms(page: string) {
  const forms = [...page.matchAll(/<form[^>]*>/g)].map((m) => m[0]);
  for (const form of forms) {
    expect(form, form).toMatch(/method="(post|get)"/);
    expect(form, form).toMatch(/action="\/[^/\\]/);
  }
  expect(noScriptProblems(page)).toEqual([]);
  expect(page).not.toContain('data-block');
  expect(page).not.toContain('<script');
  return forms.length;
}

const access = (props: Record<string, unknown> = {}) =>
  html(AccessRequest as never, {
    seller: 'Asha’s Kitchen',
    action: '/account/sign-in',
    fields: { next: '/account' },
    continueAction: '/account/sign-in/continue',
    continueFields: { token: 't0k3n', 'bad name': 'x' },
    anotherHref: '/account/sign-in',
    backHref: '/',
    ...props,
  });

test('sign-in: the email form posts to the app', () => {
  const page = access();
  expect(expectPlainForms(page)).toBe(1);
  expect(page).toContain('data-access-state="form"');
  expect(page).toMatch(/action="\/account\/sign-in" method="post"/);
  expect(page).toContain('type="email"');
  expect(page).toContain('name="email"');
  expect(page).toContain('autoComplete="email"');
  expect(page).toContain('required');
  expect(page).toContain('name="next" value="/account"');
  expect(page).toContain('Email me a link');
  expect(page).toContain('Enter the email you used to buy from Asha’s Kitchen');
  expect(page).not.toContain('aria-invalid');
});

test('sign-in: a bad email says what to fix and keeps what was typed', () => {
  const page = access({ invalid: true, email: 'asha@' });
  expect(page).toContain('aria-invalid="true"');
  expect(page).toContain('Enter an email like name@example.com.');
  expect(page).toContain('value="asha@"');
});

test('sign-in: busy waits on the button', () => {
  const page = access({ state: 'busy', email: 'asha@example.com' });
  expect(page).toContain('aria-busy="true"');
  expect(page).toContain('disabled');
  expect(page).toContain('Sending your link');
  expect(page).not.toContain('Enter an email like');
});

test('sign-in: sent never says whether they bought here', () => {
  const page = access({ state: 'sent', email: 'asha@example.com' });
  expect(page).toContain('Check your email');
  expect(page).toContain('If you bought here, a link is on its way to');
  expect(page).toContain('asha@example.com');
  expect(page).toContain('role="status"');
  expect(page).toContain('Use another email');
  expect(page).not.toContain('<form');
  expect(access({ state: 'sent' })).toContain(
    'If you bought here, a link is on its way.'
  );
});

test('sign-in: the emailed link lands on Continue, a form', () => {
  const page = access({ state: 'landing', email: 'asha@example.com' });
  expect(expectPlainForms(page)).toBe(1);
  expect(page).toContain('/account/sign-in/continue');
  expect(page).toContain('name="token" value="t0k3n"');
  expect(page).not.toContain('bad name');
  expect(page).toContain('Continue');
  expect(page).not.toContain('type="email"');
});

test('sign-in: an old link says so and asks again', () => {
  const page = access({ state: 'expired' });
  expect(page).toContain('This link doesn’t work any more');
  expect(page).toContain('type="email"');
  expect(expectPlainForms(page)).toBe(1);
});

test('sign-in: every state draws, an unknown one is the form', () => {
  for (const state of ACCESS_REQUEST_STATES) {
    expect(access({ state }), state).toContain(`data-access-state="${state}"`);
  }
  expect(access({ state: 'odd' })).toContain('data-access-state="form"');
});

test('sign-in: an address off the site is never a form', () => {
  for (const action of [
    'https://elsewhere.example/x',
    '//x.example',
    'javascript:alert(1)',
  ]) {
    const page = access({ action, state: 'form' });
    expect(page, action).not.toContain('<form');
    const landing = access({ continueAction: action, state: 'landing' });
    expect(landing, action).not.toContain('<form');
  }
});

const PURCHASES = [
  {
    title: 'Spice chart',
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
    href: '/learn/c1',
  },
  {
    title: 'One to one call',
    kind: 'booking',
    state: 'upcoming',
    on: '2027-01-12',
    detail: 'Tuesday, 10:00',
    href: '/account/bookings/b1',
  },
];

const account = (props: Record<string, unknown> = {}) =>
  html(BuyerAccount as never, {
    seller: 'Asha’s Kitchen',
    email: 'asha@example.com',
    purchases: PURCHASES,
    signOutAction: '/account/sign-out',
    backHref: '/',
    ...props,
  });

test('purchases: the app’s list is cleaned', () => {
  expect(cleanPurchases(null)).toEqual([]);
  expect(
    cleanPurchases([
      null,
      { title: ' ', kind: 'download' },
      { title: 'A', kind: 'odd' },
      {
        title: ' B ',
        kind: 'course',
        state: 'odd',
        href: 'https://elsewhere.example/b',
        detail: ' ',
      },
      { title: 'C', kind: 'booking', state: 'past', href: '/b/c' },
    ])
  ).toEqual([
    { title: 'B', kind: 'course' },
    { title: 'C', kind: 'booking', state: 'past', href: '/b/c' },
  ]);
});

test('purchases: each shows its kind, state, date and link', () => {
  const page = account();
  expect(expectPlainForms(page)).toBe(1);
  expect(page).toContain('Your purchases from Asha’s Kitchen');
  expect(page).toContain('Signed in as asha@example.com');
  for (const kind of ['download', 'membership', 'course', 'booking']) {
    expect(page).toContain(`data-purchase-kind="${kind}"`);
  }
  expect(page).toContain(
    'Bought on <time dateTime="2026-11-02">November 2, 2026</time>'
  );
  expect(page).toContain(
    'On <time dateTime="2027-01-12">January 12, 2027</time>'
  );
  expect(page).toContain('Payment failed');
  expect(page).toContain('Get your files');
  expect(page).toContain('Manage membership');
  expect(page).toContain('Go to the course');
  expect(page).toContain('See the booking');
  expect(page).toContain('href="/learn/c1"');
  expect(page).toContain('/account/sign-out');
  expect(page).toContain('Sign out');
});

test('purchases: every state has words, and a dated one needs its date', () => {
  for (const state of PURCHASE_STATES) {
    const page = account({
      purchases: [{ title: 'X', kind: 'membership', state, on: '2027-01-01' }],
    });
    expect(page, state).toContain(`data-state="${state}"`);
  }
  const undated = account({
    purchases: [{ title: 'X', kind: 'membership', state: 'ending' }],
  });
  expect(undated).not.toContain('data-state=');
});

test('purchases: none yet says so', () => {
  const page = account({ purchases: [] });
  expect(page).toContain('Nothing here yet.');
  expect(page).toContain('data-buyer-empty');
});

const membership = (props: Record<string, unknown> = {}) =>
  html(SubscriptionManage as never, {
    tier: 'Supporter',
    status: 'active',
    nextCharge: { amount: '₹299', date: '2027-01-14' },
    cancel: { action: '/account/membership/cancel', fields: { sub: 's1' } },
    keep: { action: '/account/membership/keep', fields: { sub: 's1' } },
    switchTiers: [
      {
        tier: 'Patron',
        detail: '₹999 a month',
        action: '/account/membership/switch',
        fields: { to: 'patron' },
      },
      { tier: 'Elsewhere', action: 'https://elsewhere.example/switch' },
    ],
    payHref: 'https://pay.example/invoice/1',
    rejoinHref: '/join',
    backHref: '/account',
    ...props,
  });

test('membership: active shows the next charge, switching and cancelling', () => {
  const page = membership();
  expect(expectPlainForms(page)).toBe(2);
  expect(page).toContain('data-membership-status="active"');
  expect(page).toContain('Supporter');
  expect(page).toContain(
    '₹299 on <time dateTime="2027-01-14">January 14, 2027</time>'
  );
  expect(page).toContain('Switch to Patron');
  expect(page).toContain('₹999 a month');
  expect(page).not.toContain('Elsewhere');
  expect(page).toContain('Cancel at the end of this period');
  expect(page).toContain('You keep everything until');
  expect(page).toContain('name="sub" value="s1"');
  expect(page).not.toContain('Keep my membership');
  expect(page).not.toContain('data-action="pay_now"');
});

test('membership: a free trial says when it ends', () => {
  const page = membership({ status: 'trial', trialEnds: '2026-12-28' });
  expect(page).toContain('Free trial until <time dateTime="2026-12-28">');
  expect(membership({ status: 'trial' })).toContain('>Free trial<');
});

test('membership: a failed payment shows the app’s Pay now link', () => {
  const page = membership({ status: 'payment-failed' });
  expect(page).toContain('Your last payment didn’t go through.');
  expect(page).toContain('href="https://pay.example/invoice/1"');
  expect(page).toContain('data-action="pay_now"');
  expect(page).toContain('role="status"');
  expect(
    membership({ status: 'payment-failed', payHref: 'javascript:alert(1)' })
  ).not.toContain('data-action="pay_now"');
});

test('membership: ending offers Keep my membership, and nothing else', () => {
  const page = membership({ status: 'ending', endsOn: '2027-01-14' });
  expect(expectPlainForms(page)).toBe(1);
  expect(page).toContain('Ends on <time dateTime="2027-01-14">');
  expect(page).toContain('Your membership ends on');
  expect(page).toContain('/account/membership/keep');
  expect(page).toContain('Keep my membership');
  expect(page).not.toContain('Cancel at the end');
  expect(page).not.toContain('Switch to');
  expect(page).not.toContain('Next charge');
});

test('membership: ended offers Join again', () => {
  const page = membership({ status: 'ended' });
  expect(expectPlainForms(page)).toBe(0);
  expect(page).toContain('This membership has ended.');
  expect(page).toContain('href="/join"');
  expect(page).not.toContain('Next charge');
});

test('membership: the switch preview shows today’s charge before confirming', () => {
  const page = membership({
    preview: {
      tier: 'Patron',
      today: '₹700',
      then: '₹999 a month',
      from: '2027-01-14',
      action: '/account/membership/switch/confirm',
      fields: { to: 'patron' },
      backHref: '/account/membership',
    },
  });
  expect(expectPlainForms(page)).toBe(1);
  expect(page).toContain('Switch to Patron?');
  expect(page).toContain('Charged today');
  expect(page).toContain('data-charge-today="">₹700<');
  expect(page).toContain('₹999 a month on <time dateTime="2027-01-14">');
  expect(page).toContain('/account/membership/switch/confirm');
  expect(page).toContain('Keep Supporter');
  expect(page).not.toContain('Cancel at the end');
});

test('membership: every status draws, an unknown one is active', () => {
  for (const status of SUBSCRIPTION_STATUSES) {
    expect(membership({ status }), status).toContain(
      `data-membership-status="${status}"`
    );
  }
  expect(membership({ status: 'odd' })).toContain(
    'data-membership-status="active"'
  );
});

test('members area: heading, tier, the sections, community and manage', () => {
  const page = html(
    MembersArea as never,
    {
      tier: 'Supporter',
      communityHref: 'https://chat.example/room',
      manageHref: '/account/membership',
    },
    createElement('p', { 'data-sample': '' }, 'Members only')
  );
  expect(expectPlainForms(page)).toBe(0);
  expect(page).toContain('Members area');
  expect(page).toContain('Your plan: Supporter');
  expect(page).toContain('data-sample=""');
  expect(page).toContain('href="https://chat.example/room"');
  expect(page).toContain('Join the community');
  expect(page).toContain('href="/account/membership"');
  expect(page).toContain('Manage your membership');
  const bare = html(MembersArea as never, {
    title: 'Inside the kitchen',
    communityHref: 'javascript:alert(1)',
    manageHref: 'https://elsewhere.example',
  });
  expect(bare).toContain('Inside the kitchen');
  expect(bare).not.toContain('Join the community');
  expect(bare).not.toContain('Manage your membership');
});

test('the words come from the page and the app’s labels', () => {
  const page = access({ labels: { send: 'Send the link' } });
  expect(page).toContain('Send the link');
  const german = html(MembersArea as never, {
    tier: 'Unterstützer',
    labels: { title: 'Nur für Mitglieder' },
  });
  expect(german).toContain('Nur für Mitglieder');
});
