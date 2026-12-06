// public/llms.txt is generated from src/network.json by scripts/gen-llms.mjs: the committed file is current, says the same thing about the
// networks as the page (`liveOn` in src/network.ts), and lists the legal pages that exist.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import network from '../src/network.json'
import { liveOn } from '../src/network'
// @ts-expect-error the script is plain JavaScript with JSDoc types
import { render, renderRobots, renderSitemap, liveOn as scriptLiveOn } from '../scripts/gen-llms.mjs'

// The generated discovery files are current and agree with the page.
describe('llms.txt', () => {
  // The file on disk is exactly what the generator writes from the network data.
  it('is the committed file the generator produces', () => {
    expect(readFileSync('public/llms.txt', 'utf8')).toBe(render(network))
  })

  // The sentence matches the page's own wording, for every status the records can report.
  it('says where the tools run in the page\'s own words', () => {
    expect(scriptLiveOn(network)).toBe(liveOn)
    expect(scriptLiveOn({ mainnet: { status: 'live' } })).toBe('Live on Sui testnet and mainnet.')
    expect(scriptLiveOn({ mainnet: { status: 'partial' } })).toBe('Live on Sui testnet; mainnet is coming.')
  })

  // The sitemap lists the home page and every legal page once, on this host only; robots.txt names the sitemap.
  it('has the committed sitemap and robots.txt the generator produces, the sitemap naming every legal page once', () => {
    const legal = readdirSync('public/legal').filter((f) => f.endsWith('.html'))
    const xml = readFileSync('public/sitemap.xml', 'utf8')
    expect(xml).toBe(renderSitemap(legal))
    expect(readFileSync('public/robots.txt', 'utf8')).toBe(renderRobots())
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
    expect(new Set(locs).size).toBe(locs.length)
    expect(locs).toHaveLength(legal.length + 1)
    for (const loc of locs) expect(loc).toMatch(/^https:\/\/meddleware\.co\.uk\//)
    expect(readFileSync('public/robots.txt', 'utf8')).toContain('Sitemap: https://meddleware.co.uk/sitemap.xml')
  })

  // A link to a legal page that does not exist would be a dead end for an agent.
  it('links only legal pages that exist', () => {
    for (const m of readFileSync('public/llms.txt', 'utf8').matchAll(/meddleware\.co\.uk\/legal\/([a-z-]+\.html)/g)) {
      expect(existsSync(`public/legal/${m[1]}`), m[1]).toBe(true)
    }
  })
})
