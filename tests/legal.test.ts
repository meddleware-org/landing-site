// The static legal pages (public/legal): each is a complete page with one heading and a main landmark, shares one stylesheet, carries the
// company line, loads nothing from another origin, uses no inline style or script, and every link to another legal page resolves to a file.
// The pages are hand-written HTML, so this test is what keeps them from drifting apart.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// The folder served at /legal/.
const DIR = 'public/legal'
// Every page written for this site (the Kopimi PDF is a document, not a page).
const pages = readdirSync(DIR).filter((f) => f.endsWith('.html'))
// The role addresses the pages may name: each must be one the company actually answers (mail is a catch-all on the domain).
const ROLE_ADDRESSES = ['hello', 'privacy', 'complaints', 'abuse', 'support', 'accessibility', 'security']

describe('legal pages', () => {
  it('has the eleven pages the footer navigation lists', () => {
    expect(pages.sort()).toEqual([
      'acceptable-use.html',
      'accessibility.html',
      'copyleft.html',
      'copyright-complaints.html',
      'copyright.html',
      'index.html',
      'privacy.html',
      'requests.html',
      'security.html',
      'storage.html',
      'terms.html',
    ])
  })

  describe.each(pages)('%s', (name) => {
    // The page source.
    const html = readFileSync(join(DIR, name), 'utf8')

    it('is a complete English page with one heading in a main landmark', () => {
      expect(html.startsWith('<!DOCTYPE html>')).toBe(true)
      expect(html).toContain('<html lang="en-GB">')
      expect(html).toMatch(/<title>[^<]+ · Meddleware<\/title>/)
      expect(html.match(/<h1>/g)).toHaveLength(1)
      expect(html).toMatch(/<main id="main">[\s\S]*<\/main>/)
      expect(html).toContain('<a class="skip" href="#main">')
    })

    it('shares the one stylesheet and has no inline style or script', () => {
      expect(html).toContain('<link rel="stylesheet" href="/legal/legal.css" />')
      expect(html).not.toMatch(/<style\b|<script\b|\sstyle=|\sonclick=/)
    })

    it('names the company as the law requires', () => {
      expect(html).toContain('Meddleware is the trading name of Meddleware Ltd')
      expect(html).toContain('company number 17599393')
      expect(html).not.toContain('Meddleware Limited')
    })

    it('loads nothing from another origin', () => {
      expect(html).not.toMatch(/<(script|img|iframe|source)\b[^>]*(src|srcset)=/)
      expect(html).not.toMatch(/<link\b[^>]*href="https?:/)
    })

    it('links only to legal pages that exist, and to role addresses we answer', () => {
      for (const m of html.matchAll(/href="\/legal\/([^"#]+)"/g)) expect(existsSync(join(DIR, m[1]!)), m[1]).toBe(true)
      for (const m of html.matchAll(/href="mailto:([^"@]+)@meddleware\.co\.uk"/g)) expect(ROLE_ADDRESSES, m[1]).toContain(m[1])
      expect(html).not.toMatch(/href="mailto:(?![^"@]+@meddleware\.co\.uk")/)
    })

    it('has no placeholder left in it', () => {
      expect(html).not.toMatch(/\[[^\]<>]*\]|TODO|FIXME|lorem/i)
    })
  })

  it('lists every page in the footer navigation of every page', () => {
    for (const name of pages) {
      const html = readFileSync(join(DIR, name), 'utf8')
      for (const other of pages) expect(html, `${name} -> ${other}`).toContain(`href="/legal/${other}"`)
    }
  })
})
