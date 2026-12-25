import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { CreatorFooter } from '../src';

const meta = {
  title: 'Blocks/CreatorFooter',
  component: CreatorFooter,
  tags: ['autodocs'],
  args: {
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Refunds', href: '/refunds' },
    ],
  },
} satisfies Meta<typeof CreatorFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The policy links in a named list, then the credit. */
export const Default: Story = {
  play: async ({ canvas }) => {
    const nav = canvas.getByRole('navigation', { name: 'Site policies' });
    await expect(nav).toBeInTheDocument();
    await expect(canvas.getByRole('link', { name: 'Privacy' })).toHaveAttribute(
      'href',
      '/privacy'
    );
    await expect(canvas.getByRole('link', { name: 'Refunds' })).toBeVisible();
    await expect(canvas.getByText('Made with Levuche')).toBeVisible();
  },
};

/** `credit={null}` leaves only the links. */
export const NoCredit: Story = {
  args: { credit: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Made with Levuche')).toBeNull();
    await expect(canvas.getAllByRole('link')).toHaveLength(2);
  },
};

/** No policy links: no empty navigation, only the credit. */
export const NoLinks: Story = {
  args: { links: [] },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('navigation')).toBeNull();
    await expect(canvas.getByText('Made with Levuche')).toBeVisible();
  },
};

/** The creator's own footer (C13): small links, copyright and credits. */
export const OwnFooter: Story = {
  args: {
    align: 'center',
    menu: [
      { label: 'All guides', href: '/guides' },
      { label: 'Portfolio', href: '/work' },
      { label: 'Prefer email?', href: 'mailto:hi@example.com' },
    ],
    copyright: '© {year} Ana Silva',
    credits: 'Photos by Ana',
    year: 2026,
  },
  play: async ({ canvas }) => {
    const menu = canvas.getByRole('navigation', { name: 'Site links' });
    await expect(menu).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: 'All guides' })
    ).toHaveAttribute('href', '/guides');
    await expect(canvas.getByText('© 2026 Ana Silva')).toBeVisible();
    await expect(canvas.getByText('Photos by Ana')).toBeVisible();
    await expect(
      canvas.getByRole('navigation', { name: 'Site policies' })
    ).toBeVisible();
  },
};

/** `divider={false}` (ui#316): no line above, the policy links kept. */
export const NoLineAbove: Story = {
  args: { divider: false },
  play: async ({ canvasElement, canvas }) => {
    const footer = canvasElement.querySelector('footer');
    await expect(footer).toHaveAttribute('data-footer-divider', 'off');
    await expect(getComputedStyle(footer as HTMLElement).borderTopWidth).toBe(
      '0px'
    );
    await expect(
      canvas.getByRole('navigation', { name: 'Site policies' })
    ).toBeVisible();
  },
};
