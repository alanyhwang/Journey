import { expect, test, type Locator, type Page } from '@playwright/test';

import { resetTestDatabase } from './support/test-db';

test.describe.configure({ mode: 'serial' });
test.beforeAll(() => resetTestDatabase());

const daysAgo = (n: number) => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
const day = daysAgo(3);
const SHOTS = process.env.DECOR_SHOTS;

const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` });
};
const drawer = (page: Page) => page.getByRole('region', { name: 'Decorate this page' });
const layer = (page: Page, side: 'left' | 'right') =>
  page.locator(`[data-decor-spread] > div > [data-decor-layer="${side}"]`);

async function centre(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('not visible');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
}

async function inkedPixels(page: Page, side: 'left' | 'right'): Promise<number> {
  return layer(page, side)
    .locator('canvas[data-decoration="doodle"]')
    .evaluateAll((canvases) =>
      canvases.reduce((sum, c) => {
        const canvas = c as HTMLCanvasElement;
        const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
        let n = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) n++;
        return sum + n;
      }, 0),
    );
}

test('a blank page can’t be decorated until something is written', async ({ page }) => {
  await page.goto(`/journal/${day}`);
  await expect(page.getByRole('button', { name: 'Decorate' })).toBeDisabled();

  const left = page.getByRole('region', { name: 'Gratitude' });
  await left.getByRole('button', { name: 'Add gratitude' }).click();
  await left
    .getByPlaceholder('Something small that made you smile…')
    .fill('Cocoa with marshmallows');
  await left.getByRole('button', { name: 'Save' }).click();
  await expect(left.getByText('Cocoa with marshmallows')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Decorate' })).toBeEnabled();
});

test('sticks a sticker on, moves it to the other page and keeps it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`/journal/${day}`);

  await page.getByRole('button', { name: 'Decorate' }).click();
  await expect(drawer(page)).toBeVisible();
  await expect(page.getByRole('grid')).toBeHidden();

  await drawer(page).getByRole('button', { name: 'Add Orange cat sticker' }).click();
  const cat = layer(page, 'left').getByRole('button', { name: 'Orange cat sticker' });
  await expect(cat).toBeVisible();

  await drawer(page).getByRole('radio', { name: 'Woodland' }).click();
  const owl = drawer(page).getByRole('button', { name: 'Add Owl sticker' });
  const from = await centre(owl);
  const right = await centre(layer(page, 'right'));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y, { steps: 4 });
  await page.mouse.move(right.x, right.y - 60, { steps: 10 });
  await page.mouse.up();
  await expect(layer(page, 'right').getByRole('button', { name: 'Owl sticker' })).toBeVisible();

  const c = await centre(cat);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move(right.x + 40, right.y + 80, { steps: 12 });
  await page.mouse.up();
  await expect(
    layer(page, 'right').getByRole('button', { name: 'Orange cat sticker' }),
  ).toBeVisible();
  await shot(page, 'decor-stickers');

  const moved = layer(page, 'right').getByRole('button', { name: 'Orange cat sticker' });
  await moved.focus();
  await page.keyboard.press('=');
  await page.keyboard.press(']');
  await expect(moved).toHaveAttribute('style', /rotate\(/);

  await page.reload();
  await page.getByRole('button', { name: 'Decorate' }).click();
  await expect(
    layer(page, 'right').getByRole('button', { name: 'Orange cat sticker' }),
  ).toBeVisible();
  await expect(layer(page, 'right').getByRole('button', { name: 'Owl sticker' })).toBeVisible();

  await layer(page, 'right').getByRole('button', { name: 'Owl sticker' }).click();
  await drawer(page).getByRole('button', { name: 'Remove' }).click();
  await expect(layer(page, 'right').getByRole('button', { name: 'Owl sticker' })).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('adds washi tape and stretches it', async ({ page }) => {
  await page.goto(`/journal/${day}`);
  await page.getByRole('button', { name: 'Decorate' }).click();
  await drawer(page).getByRole('tab', { name: 'Washi' }).click();
  await drawer(page).getByRole('button', { name: 'Add Gingham washi tape' }).click();
  const tape = layer(page, 'left').getByRole('button', { name: 'Gingham washi tape' });
  await expect(tape).toBeVisible();
  const before = (await tape.boundingBox())!.width;
  await drawer(page).getByRole('button', { name: 'Longer' }).click();
  await expect.poll(async () => (await tape.boundingBox())!.width).toBeGreaterThan(before);
});

test('doodles with the pixel pencil, undoes, erases and keeps the drawing', async ({ page }) => {
  await page.goto(`/journal/${day}`);
  await page.getByRole('button', { name: 'Decorate' }).click();
  await drawer(page).getByRole('tab', { name: 'Pencil' }).click();
  await drawer(page).getByRole('radio', { name: 'Rose' }).click();

  const { box } = await centre(layer(page, 'left'));
  const y = box.y + box.height * 0.8;
  await page.mouse.move(box.x + 40, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 40, y, { steps: 20 });
  await page.mouse.up();
  await expect.poll(() => inkedPixels(page, 'left')).toBeGreaterThan(100);
  const drawn = await inkedPixels(page, 'left');

  await drawer(page).getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => inkedPixels(page, 'left')).toBe(0);
  await drawer(page).getByRole('button', { name: 'Redo' }).click();
  await expect.poll(() => inkedPixels(page, 'left')).toBe(drawn);

  await drawer(page).getByRole('radio', { name: 'Eraser' }).click();
  const mid = box.x + box.width / 2;
  await page.mouse.move(mid, y - 10);
  await page.mouse.down();
  await page.mouse.move(mid, y + 10, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => inkedPixels(page, 'left')).toBeLessThan(drawn);
  const erased = await inkedPixels(page, 'left');
  expect(erased).toBeGreaterThan(drawn / 2);
  await shot(page, 'decor-pencil');

  await page.waitForTimeout(1200);
  await page.reload();
  await expect.poll(() => inkedPixels(page, 'left')).toBe(erased);
});

test('a sticker under a doodle can still be picked up', async ({ page }) => {
  await page.goto(`/journal/${day}`);
  await page.getByRole('button', { name: 'Decorate' }).click();
  const cat = layer(page, 'right').getByRole('button', { name: 'Orange cat sticker' });
  const { x, y } = await centre(cat);

  await drawer(page).getByRole('tab', { name: 'Pencil' }).click();
  await page.mouse.move(x - 60, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => inkedPixels(page, 'right')).toBeGreaterThan(0);

  await drawer(page).getByRole('tab', { name: 'Stickers' }).click();
  await page.mouse.click(x, y);
  await expect(cat).toHaveAttribute('aria-pressed', 'true');
});

test('outside decorate mode the page works through the decorations', async ({ page }) => {
  await page.goto(`/journal/${day}`);
  await expect(page.getByRole('grid')).toBeVisible();
  await expect(layer(page, 'right').locator('[data-decoration="sticker"]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Orange cat sticker' })).toHaveCount(0);
  await shot(page, 'decor-done');
  await page
    .getByRole('region', { name: 'Gratitude' })
    .getByRole('button', { name: 'Add gratitude' })
    .click();
  await expect(page.getByPlaceholder('Something small that made you smile…')).toBeVisible();
});
