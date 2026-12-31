import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import {
  Certificate,
  CertificateCheck,
  CertificateName,
  contrastRatio,
} from '../src';
import { CERTIFICATE, COURSE } from '../e2e/course-samples';
import { SAMPLE_PICTURE } from './block-samples';
import { expectNoSideScroll, expectNothingDead } from './course-story';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

/*
 * A course's certificate, on a screen and on paper (use the browser's Print
 * to see it alone on its page), the public page that checks one, and the
 * form a learner types their name in.
 */

const meta = {
  title: 'Selling/Certificate',
  component: Certificate,
  parameters: { frame: 'wide' },
  args: {
    ...CERTIFICATE,
    checkHref: '/certificate/DO-7K4M-92QX',
    correctHref: '/learn/spice/certificate/name',
    backHref: '/learn/spice',
  },
} satisfies Meta<typeof Certificate>;

export default meta;
type Story = StoryObj<typeof meta>;

const sheetOf = (root: HTMLElement) =>
  root.querySelector<HTMLElement>('[data-certificate-sheet]')!;

/** A sheet of paper on a wide screen; words at a normal size on a phone. */
const certificate = (
  screen: Parameters<typeof onScreen>[0],
  args: Partial<Story['args']> = {},
  dark = false
): Story => ({
  globals: { ...onScreen(screen), ...(dark ? { theme: 'dark' } : {}) },
  args,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText(CERTIFICATE.number)).toBeVisible();
    // Always, whatever the design.
    await expect(
      canvas.getByText(/It isn’t a degree or a licence/)
    ).toBeVisible();
    const sheet = sheetOf(canvasElement);
    const look = getComputedStyle(sheet);
    const heading = canvas.getByRole('heading', { level: 1 });
    const hex = (color: string) =>
      `#${color
        .match(/\d+/g)!
        .slice(0, 3)
        .map((part) => Number(part).toString(16).padStart(2, '0'))
        .join('')}`;
    for (const front of [look.color, getComputedStyle(heading).color])
      await expect(
        contrastRatio(hex(front), hex(look.backgroundColor))
      ).toBeGreaterThanOrEqual(4.5);
    await expect(sheet.scrollHeight).toBeLessThanOrEqual(
      sheet.clientHeight + 1
    );
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
});

export const OnAPhone = certificate('small');
export const OnATablet = certificate('tablet');
export const OnADesktop = certificate('desktop');
/** Paper is paper: a dark page doesn't change it. */
export const OnADarkPage = certificate('desktop', {}, true);
/** A band down the side, on US letter, in the creator's colours. */
export const Band = certificate('desktop', {
  paper: 'letter',
  logo: SAMPLE_PICTURE,
  design: { style: 'band', paper: '#fffaf0', accent: '#0f766e' },
  signer: { ...CERTIFICATE.signer, signature: SAMPLE_PICTURE },
});
export const Plain = certificate('desktop', { design: { style: 'plain' } });
/** Colours that can't be read are moved until they can. */
export const PaleColours = certificate('desktop', {
  design: { paper: '#fff4c2', ink: '#ffe27a', accent: '#ffd23f' },
});
/** The longest words it takes. */
export const LongNames = certificate('desktop', {
  learner:
    'Maria Aurelia Donaudampfschifffahrtsgesellschaft de la Fuente y Villanueva',
  courseTitle:
    'The complete home cook’s guide to blending, roasting and keeping your own spices',
});
export const LongNamesOnAPhone = certificate('small', LongNames.args);

type CheckStory = StoryObj<typeof CertificateCheck>;

const FOUND = {
  number: CERTIFICATE.number,
  courseTitle: COURSE,
  seller: CERTIFICATE.seller,
  issuedOn: '2026-12-29',
  finishedOn: '2026-12-28',
  hours: '12 hours',
  checkAction: '/certificate',
};

/** Valid, with the name the learner agreed to show. */
export const Valid: CheckStory = {
  globals: onScreen('small'),
  parameters: { frame: 'column' },
  render: () => (
    <CertificateCheck {...FOUND} state="valid" learner="Asha Rao" />
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole('heading', { name: 'This certificate is valid' })
    ).toBeVisible();
    await expect(canvas.getByText('Asha Rao')).toBeVisible();
    await expectTapSize(
      canvas.getByRole('button', { name: 'Check this number' }),
      'check'
    );
    await expectNoSideScroll(canvasElement);
    await expectNothingDead(canvasElement);
  },
};

/** No name shown, ended, run out, and a number nobody knows. */
export const OtherAnswers: CheckStory = {
  globals: { ...onScreen('phone'), theme: 'dark' },
  parameters: { frame: 'column' },
  render: () => (
    <div className="flex flex-col gap-10">
      <CertificateCheck {...FOUND} headingAs="h2" state="valid" />
      <CertificateCheck
        {...FOUND}
        headingAs="h2"
        state="ended"
        endedOn="2027-01-02"
        endReason="replaced"
      />
      <CertificateCheck
        {...FOUND}
        headingAs="h2"
        state="expired"
        validUntil="2026-06-30"
      />
      <CertificateCheck {...FOUND} headingAs="h2" state="unknown" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    // The three that are known say it; the unknown one has no name to hide.
    await expect(
      canvas.getAllByText('The learner chose not to show it here')
    ).toHaveLength(3);
    await expect(canvas.getByText('A newer one took its place.')).toBeVisible();
    await expect(
      canvas.getByRole('heading', { name: 'We don’t know this number' })
    ).toBeVisible();
    await expectNoSideScroll(canvasElement);
  },
};

type NameStory = StoryObj<typeof CertificateName>;

/** Typing the name: showing it to others starts off. */
export const TypeTheName: NameStory = {
  globals: onScreen('small'),
  parameters: { frame: 'column' },
  render: () => (
    <CertificateName
      action="/learn/spice/certificate/name"
      backHref="/learn/spice"
    />
  ),
  play: async ({ canvas, canvasElement }) => {
    const show = canvas.getByRole('checkbox', { name: /Show my name/ });
    await expect(show).not.toBeChecked();
    await userEvent.type(
      canvas.getByRole('textbox', { name: 'Your full name' }),
      'Asha Rao'
    );
    await userEvent.tab();
    await expect(show).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(show).toBeChecked();
    await expectTapSize(
      canvas.getByRole('button', { name: 'See how it looks' }),
      'preview'
    );
    await expectNothingDead(canvasElement);
  },
};

/** How it will look, before it's made. */
export const SeeItFirst: NameStory = {
  globals: onScreen('phone'),
  parameters: { frame: 'column' },
  render: () => {
    const { learner, ...preview } = CERTIFICATE;
    return (
      <CertificateName
        action="/learn/spice/certificate/name"
        name={learner}
        preview={preview}
        showName
      />
    );
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(sheetOf(canvasElement)).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Make my certificate' })
    ).toBeVisible();
    await expect(
      canvas.getByRole('button', { name: 'Change it' })
    ).toBeVisible();
    await expectNothingDead(canvasElement);
  },
};
