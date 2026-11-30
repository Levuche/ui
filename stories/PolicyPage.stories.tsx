import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { PolicyPage } from '../src';

const meta = {
  title: 'Blocks/PolicyPage',
  component: PolicyPage,
  tags: ['autodocs'],
  args: {
    title: 'Privacy policy',
    description: 'How Chai Co. uses what you share with us.',
    updated: '2026-11-30',
    pageName: 'Chai Co.',
    backHref: '/',
    text: [
      '## What we keep',
      '',
      'Your **email address**, when you join the newsletter.',
      '',
      '### How long',
      '',
      '- Until you unsubscribe',
      '- Or ask us to delete it on the [contact page](/contact)',
    ].join('\n'),
  },
} satisfies Meta<typeof PolicyPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The title as the page heading, the date, headings with ids, the back link. */
export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Privacy policy' })
    ).toBeVisible();
    await expect(
      canvas.getByText('Last updated November 30, 2026')
    ).toBeVisible();
    await expect(
      canvas.getByRole('heading', { level: 2, name: 'What we keep' })
    ).toHaveAttribute('id', 'what-we-keep');
    await expect(
      canvas.getByRole('heading', { level: 3, name: 'How long' })
    ).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'Back to Chai Co.' })
    ).toHaveAttribute('href', '/');
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
  },
};

/** With no date, no back link and no description, only the title and text. */
export const Plain: Story = {
  args: { updated: undefined, backHref: undefined, description: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/Last updated/)).toBeNull();
    await expect(canvas.queryByRole('link', { name: /Back to/ })).toBeNull();
    await expect(
      canvas.getByRole('heading', { level: 1, name: 'Privacy policy' })
    ).toBeVisible();
  },
};

/** The page's language sets the words and the date. */
export const German: Story = {
  args: { locale: 'de', labels: { updated: 'Zuletzt aktualisiert am {date}' } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText('Zuletzt aktualisiert am 30. November 2026')
    ).toBeVisible();
  },
};
