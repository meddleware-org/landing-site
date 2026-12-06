// The static legal pages (public/legal), checked in the built site: WCAG 2.2 AA and AAA in the light and the dark scheme, no horizontal scroll at
// 320 CSS pixels (reflow), and no horizontal overflow at 200% text size. These pages are not the app, so the app's own suite
// (a11y.spec.ts, which drives the colour-mode and season controls) does not apply; they follow the system colour scheme only.
import { expect, test } from '@playwright/test'
import { expectAccessible } from '@meddleware/frontend-config/axe'

// Every page of the folder, by path.
const PAGES = [
  'index',
  'terms',
  'privacy',
  'storage',
  'requests',
  'acceptable-use',
  'copyright-complaints',
  'security',
  'accessibility',
  'copyright',
  'copyleft',
]

for (const name of PAGES) {
  test.describe(`legal/${name}`, () => {
    for (const scheme of ['light', 'dark'] as const) {
      test(`WCAG 2.2 AA and AAA (${scheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
        await page.goto(`/legal/${name}.html`)
        await page.getByRole('heading', { level: 1 }).waitFor()
        await expectAccessible(page, { aaa: 'gate' })
      })
    }

    test('reflows at 320 CSS pixels with no horizontal scroll', async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 })
      await page.goto(`/legal/${name}.html`)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    })

    test('holds at 200% text size', async ({ page }) => {
      await page.setViewportSize({ width: 640, height: 640 })
      await page.goto(`/legal/${name}.html`)
      await page.addStyleTag({ content: 'html { font-size: 200% }' })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    })
  })
}
