import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { createElement, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { CreatorTheme, QrCode, SaveContact } from '../src';
import { pictureExtension } from '../src/organisms/qr-code';

/*
 * "Add to contacts" and "Save the QR code" are data: links (ui#302). A
 * browser won't open a data: address as a page, but with `download` it
 * saves it as a file. Clicked here as a visitor would, on a real page.
 */

test('an own QR picture is saved with its own file type', () => {
  expect(pictureExtension('https://cdn.example.com/qr.JPEG?w=400')).toBe('jpg');
  expect(pictureExtension('https://cdn.example.com/qr.webp')).toBe('webp');
  expect(pictureExtension('data:image/gif;base64,R0lG')).toBe('gif');
  expect(pictureExtension('https://cdn.example.com/qr')).toBe('png');
  expect(pictureExtension(null)).toBe('png');
});

async function show(page: Page, element: ReactNode) {
  await page.goto('/');
  await page.evaluate(
    (html) => {
      const box = document.createElement('div');
      box.id = 'downloads';
      box.innerHTML = html;
      document.body.prepend(box);
    },
    renderToString(
      createElement(CreatorTheme, { theme: { scheme: 'light' } }, element)
    )
  );
  return page.locator('#downloads');
}

/** Clicks the link and returns the saved file's name and words. */
async function save(page: Page, name: RegExp) {
  const box = page.locator('#downloads');
  const started = page.waitForEvent('download');
  await box.getByRole('link', { name }).click();
  const file = await started;
  const path = await file.path();
  return {
    name: file.suggestedFilename(),
    text: await readFile(path, 'utf8'),
    // The visitor stays on the creator's page.
    url: page.url(),
  };
}

test('"Add to contacts" saves a contact card file', async ({ page }) => {
  await show(
    page,
    createElement(SaveContact, {
      contact: {
        name: 'Asha Rao',
        org: 'Desi Origins',
        phone: '+91 98765 43210',
        email: 'hello@example.com',
      },
      buttonLabel: 'Add to contacts',
    })
  );
  const before = page.url();
  const saved = await save(page, /Add to contacts/);
  expect(saved.name).toBe('Asha Rao.vcf');
  expect(saved.text).toContain('BEGIN:VCARD');
  expect(saved.text).toContain('FN:Asha Rao');
  expect(saved.text).toContain('END:VCARD');
  expect(saved.url).toBe(before);
});

test('"Save the QR code" saves the drawn code as an SVG file', async ({
  page,
}) => {
  await show(
    page,
    createElement(QrCode, {
      value: 'https://example.com/asha',
      download: true,
      downloadLabel: 'Save the QR code',
      fileName: 'asha-qr',
    })
  );
  const link = page.locator('#downloads [data-action="qr_download"]');
  await expect(link).not.toHaveAttribute('target');
  const before = page.url();
  const saved = await save(page, /Save the QR code/);
  expect(saved.name).toBe('asha-qr.svg');
  expect(saved.text).toMatch(
    /^<svg[^>]*xmlns="http:\/\/www.w3.org\/2000\/svg"/
  );
  expect(saved.url).toBe(before);
});

test('an own QR picture from another site opens in a new tab to save', async ({
  page,
}) => {
  await show(
    page,
    createElement(QrCode, {
      value: 'https://example.com/asha',
      src: 'https://cdn.example.com/menu-qr.webp',
      download: true,
      downloadLabel: 'Save the QR code',
    })
  );
  const link = page.locator('#downloads [data-action="qr_download"]');
  await expect(link).toHaveAttribute('download', 'qr-code.webp');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});
