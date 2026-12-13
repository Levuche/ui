import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent } from 'storybook/test';
import { MapCard, QrCode, StatsRow, Timeline } from '../src';
import { expectTapSize } from './expect-tap-size';
import { onScreen } from './screens';

const meta = {
  title: 'Blocks/Info',
  component: StatsRow,
  tags: ['autodocs'],
  args: {
    title: 'In numbers',
    locale: 'en-IN',
    stats: [
      { value: 124000, label: 'Followers', format: { notation: 'compact' } },
      { value: 3200, label: 'Students', suffix: '+' },
      {
        value: 4.9,
        label: 'Average rating',
        format: { maximumFractionDigits: 1 },
      },
    ],
  },
} satisfies Meta<typeof StatsRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Three numbers that count up once when they scroll into view. */
export const Stats: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('heading', { name: 'In numbers' })
    ).toBeVisible();
    // Screen readers get the final number, whatever the count shows.
    await expect(canvas.getAllByText('1.2L').length).toBeGreaterThan(0);
    await expect(canvas.getByText('Students')).toBeVisible();
  },
};

/** Four numbers on a phone, two to a row, with no counting. */
export const StatsOnPhone: Story = {
  globals: onScreen('phone'),
  args: {
    animate: false,
    tone: 'band',
    stats: [
      { value: 12, label: 'Years cooking' },
      { value: 340, label: 'Recipes' },
      { value: 28, label: 'Countries', suffix: '+' },
      { value: 1, label: 'Cookbook' },
    ],
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('340')).toHaveLength(2);
  },
};

/** Dated milestones, with one linked. */
export const Milestones: Story = {
  render: () => (
    <Timeline
      title="How it started"
      items={[
        {
          date: '2019',
          dateTime: '2019',
          title: 'First recipe video',
          detail: 'Filmed on a phone in a rented kitchen.',
        },
        { date: '2021', dateTime: '2021', title: 'Opened the online school' },
        {
          date: 'March 2024',
          dateTime: '2024-03',
          title: 'Published the cookbook',
          href: 'https://example.com/book',
          newTab: true,
        },
      ]}
    />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
    await expect(
      canvas.getByRole('link', { name: 'Published the cookbook' })
    ).toHaveAttribute('target', '_blank');
  },
};

/** A shop with a map that loads on a tap, hours and directions. */
export const Place: Story = {
  render: () => (
    <MapCard
      place="Spice Room, Fort Kochi"
      address="12 Princess Street, Fort Kochi, Kerala"
      lat={9.9658}
      lng={76.2421}
      hours={[
        { days: 'Mon–Fri', time: '10 am – 7 pm' },
        { days: 'Sat', time: '10 am – 4 pm' },
        { days: 'Sun', time: 'Closed' },
      ]}
    />
  ),
  play: async ({ canvas }) => {
    const show = canvas.getByRole('link', {
      name: 'Show Spice Room, Fort Kochi on a map',
    });
    await expect(show).toHaveAttribute('data-action', 'map_load');
    const directions = canvas.getByRole('link', { name: /Get directions/ });
    await expect(directions).toHaveAttribute('target', '_blank');
    await expectTapSize(directions, 'Directions');
    await expect(canvas.getByText('Mon–Fri')).toBeVisible();
  },
};

/**
 * A dark map with a line over its corner. Taps on the line reach the map
 * under it, and only the loaded map is darkened.
 */
export const DarkMapWithCaption: Story = {
  render: () => (
    <MapCard
      place="Spice Room, Fort Kochi"
      address="12 Princess Street, Fort Kochi, Kerala"
      lat={9.9658}
      lng={76.2421}
      mapStyle="dark"
      mapCaption="Upstairs, blue door"
    />
  ),
  play: async ({ canvas }) => {
    const caption = canvas.getByText('Upstairs, blue door');
    await expect(caption).toBeVisible();
    await expect(getComputedStyle(caption).pointerEvents).toBe('none');
    const show = canvas.getByRole('link', {
      name: 'Show Spice Room, Fort Kochi on a map',
    });
    // The caption sits inside the map's box.
    const box = show.getBoundingClientRect();
    const line = caption.getBoundingClientRect();
    await expect(line.bottom).toBeLessThanOrEqual(box.bottom);
    await expect(line.left).toBeGreaterThanOrEqual(box.left);
    await expect(getComputedStyle(show).filter).toBe('none');
    await userEvent.click(show);
    const map = canvas.getByTitle('Map of Spice Room, Fort Kochi');
    await expect(map.getAttribute('src')).toContain('openstreetmap.org');
    await expect(getComputedStyle(map).filter).toContain('invert');
    await expect(caption).toBeVisible();
  },
};

/** A plain picture in one colour, standing in for a map picture. */
const mapPicture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#bfdbfe"/><path d="M0 240 L400 180" stroke="#fff" stroke-width="18"/><path d="M150 0 L210 400" stroke="#fff" stroke-width="12"/></svg>'
)}`;

/**
 * As a tile for a grid of tiles: a drawn map in the page's colours, the
 * place, its address and hours as words over it, and the whole tile one
 * link to directions. Nothing is asked of a map site. A square tile grows
 * taller to fit the words, never cuts them (ui#300).
 */
export const MapTile: Story = {
  render: () => (
    <div style={{ maxWidth: 200 }}>
      <MapCard
        form="tile"
        place="Fort Kochi"
        address="12 Princess Street, Fort Kochi, Kerala"
        lat={9.9658}
        lng={76.2421}
        hours={[
          { days: 'Mon–Fri', time: '10 am – 7 pm' },
          { days: 'Sat', time: '11 am – 4 pm' },
        ]}
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    // The link reads its words: where, then when.
    const link = canvas.getByRole('link', {
      name: /^Get directions to Fort Kochi, .*12 Princess Street, Fort Kochi, Kerala.*Opening hours:\s*Mon–Fri 10 am – 7 pm\s*,\s*Sat 11 am – 4 pm$/,
    });
    await expect(link).toHaveAttribute('data-action', 'directions');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link.getAttribute('href')).toContain('9.9658%2C76.2421');
    await expect(canvas.getByText('Fort Kochi')).toBeVisible();
    await expect(
      canvas.getByText('12 Princess Street, Fort Kochi, Kerala')
    ).toBeVisible();
    await expect(canvas.getByText('Mon–Fri')).toBeVisible();
    await expect(canvas.getByText('11 am – 4 pm')).toBeVisible();
    // At least square, and every word inside the tile.
    const box = link.getBoundingClientRect();
    await expect(box.height).toBeGreaterThanOrEqual(box.width - 1);
    const last = canvas.getByText('11 am – 4 pm').getBoundingClientRect();
    await expect(last.bottom).toBeLessThanOrEqual(box.bottom + 1);
    await expect(last.right).toBeLessThanOrEqual(box.right + 1);
    // A drawn map: no picture, no frame, no button to load one.
    await expect(link.querySelector('[data-map-drawing]')).not.toBeNull();
    await expect(canvasElement.querySelector('iframe')).toBeNull();
    await expect(canvasElement.querySelector('img')).toBeNull();
    await expect(canvas.getAllByRole('link')).toHaveLength(1);
    await expectTapSize(link, 'Map tile');
  },
};

/** A tile with only the place: its label over the drawn map, square. */
export const MapTilePlaceOnly: Story = {
  render: () => (
    <div style={{ maxWidth: 200 }}>
      <MapCard form="tile" place="Fort Kochi" lat={9.9658} lng={76.2421} />
    </div>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', {
      name: 'Get directions to Fort Kochi',
    });
    const box = link.getBoundingClientRect();
    await expect(Math.abs(box.width - box.height)).toBeLessThan(2);
    await expect(link).not.toHaveAttribute('data-details');
  },
};

/** A wide tile with the creator's own picture of the map. */
export const MapTileWithPicture: Story = {
  globals: { theme: 'dark' },
  render: () => (
    <div style={{ maxWidth: 416 }}>
      <MapCard
        form="tile"
        shape="wide"
        place="Spice Room, Fort Kochi"
        address="12 Princess Street, Fort Kochi, Kerala"
        image={mapPicture}
      />
    </div>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole('link', {
      name: /^Get directions to Spice Room, Fort Kochi, .*12 Princess Street/,
    });
    // No pin: directions go to the address, shown on the tile too.
    await expect(link.getAttribute('href')).toContain('12%20Princess');
    await expect(link).toHaveAttribute('data-shape', 'wide');
    await expect(link.querySelector('img')).toHaveClass('object-cover');
    await expect(link.querySelector('[data-map-drawing]')).toBeNull();
    // Two squares and the gap across, one square tall.
    const box = link.getBoundingClientRect();
    await expect(Math.abs(box.height - (box.width - 16) / 2)).toBeLessThan(2);
  },
};

/** The same place from above. */
export const SatelliteMap: Story = {
  render: () => (
    <MapCard
      place="Spice Room, Fort Kochi"
      lat={9.9658}
      lng={76.2421}
      mapStyle="satellite"
    />
  ),
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement.querySelector('[data-map-style="satellite"]')
    ).not.toBeNull();
    // Nothing loads from the map site until the visitor asks for the map.
    await expect(canvasElement.querySelector('iframe')).toBeNull();
  },
};

/** A code that opens the page, with a download button. */
export const Qr: Story = {
  render: () => (
    <QrCode
      title="Scan to open my page"
      value="https://levuche.com/desi-origins"
      fileName="desi-origins"
    />
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('img', { name: 'QR code for levuche.com/desi-origins' })
    ).toBeVisible();
    const save = canvas.getByRole('link', { name: /Save the QR code/ });
    await expect(save).toHaveAttribute('download', 'desi-origins.svg');
    await expectTapSize(save, 'Save');
  },
};
