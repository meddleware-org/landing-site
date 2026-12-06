#!/usr/bin/env node
// Write public/llms.txt, public/sitemap.xml and public/robots.txt (llms.txt is the plain-text summary an AI agent or a crawler reads first) from one template and src/network.json, so the file says
// which Sui networks the tools run on exactly as the page does, and changes the day the deployment records gain a `mainnet` key.
//
// Usage:       node scripts/gen-llms.mjs [--check]     (npm run gen:llms / check:llms)
// Reads:       src/network.json (written by `mw-network-status`).
// Writes:      public/llms.txt (without --check). Exit 1 under --check when the committed file differs.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The repository root, found from this file.
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
// The generated files.
const out = join(root, 'public/llms.txt')
const outSitemap = join(root, 'public/sitemap.xml')
const outRobots = join(root, 'public/robots.txt')

/**
 * The sentence for where the tools run: the same words as `liveOn` in src/network.ts (tests/llms.test.ts holds the two together).
 * @param {{ mainnet: { status: string } }} network - the network status data
 * @returns {string} the sentence
 */
export function liveOn(network) {
  return network.mainnet.status === 'live' ? 'Live on Sui testnet and mainnet.' : 'Live on Sui testnet; mainnet is coming.'
}

/**
 * The whole file.
 * @param {{ mainnet: { status: string } }} network - the network status data
 * @returns {string} the text of public/llms.txt
 */
export function render(network) {
  return `# Meddleware

> Permissionless, wallet-based tools for Sui and Walrus: storage, sealed (encrypted) storage, NFT-gated access passes, token issuance and an organisation treasury view. No accounts; you connect a Sui wallet. Open source (0BSD). ${liveOn(network)}

Address: https://meddleware.co.uk

Meddleware is the trading name of Meddleware Ltd, a company registered in England and Wales (no. 17599393). The tools never hold your keys or funds; transactions are signed by your own wallet.

## Tools

- [Dashboard (all tools in one place)](https://dash.meddleware.co.uk)
- [Walrus Storage](https://sui-walrus-storage.meddleware.co.uk)
- [Sealed Storage](https://sui-sealed-storage.meddleware.co.uk)
- [Access Gate](https://sui-access-gate.meddleware.co.uk)
- [Token Issuance](https://sui-token-issuance.meddleware.co.uk)
- [Treasury](https://treasury.meddleware.co.uk)
- [Status](https://status.meddleware.co.uk)
- [Roadmap](https://roadmap.meddleware.co.uk)

## Documentation

- [User documentation (llms.txt)](https://docs.meddleware.co.uk/llms.txt)
- [Developer documentation (llms.txt)](https://meddleware.dev/llms.txt)
- [Source code](https://github.com/meddleware-org)

## Legal

- [Terms of use and risk warnings](https://meddleware.co.uk/legal/terms.html)
- [Privacy notice](https://meddleware.co.uk/legal/privacy.html)
- [What our sites store in your browser](https://meddleware.co.uk/legal/storage.html)
- [Acceptable use](https://meddleware.co.uk/legal/acceptable-use.html)
- [Security contact](https://meddleware.co.uk/.well-known/security.txt)
`
}

/**
 * The sitemap (sitemaps.org protocol): the home page and every static legal page, as absolute URLs of this host.
 * @param {string[]} legalPages - the file names under public/legal ending in .html
 * @returns {string} the XML
 */
export function renderSitemap(legalPages) {
  // The home page first, then the legal pages in name order (index.html is the folder's address).
  const urls = ['https://meddleware.co.uk/', ...[...legalPages].sort().map((f) => (f === 'index.html' ? 'https://meddleware.co.uk/legal/' : `https://meddleware.co.uk/legal/${f}`))]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`
}

/**
 * robots.txt: the audience policy the site has always had (search and AI answers may use the content), plus the sitemap.
 * @returns {string} the text
 */
export function renderRobots() {
  return `# Meddleware: a human-facing app (Content Signals below).
# Content Signals (https://contentsignals.org/): search and AI answers may use this content.
User-agent: *
Content-Signal: search=yes, ai-input=yes
Allow: /

Sitemap: https://meddleware.co.uk/sitemap.xml
`
}

// Only when run as a script (the test imports the functions).
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  // The network status data.
  const network = JSON.parse(readFileSync(join(root, 'src/network.json'), 'utf8'))
  // The static legal pages the sitemap lists.
  const legal = readdirSync(join(root, 'public/legal')).filter((f) => f.endsWith('.html'))
  // Each generated file with what it should contain.
  const files = [
    [out, render(network)],
    [outSitemap, renderSitemap(legal)],
    [outRobots, renderRobots()],
  ]
  if (process.argv.includes('--check')) {
    // Whether every committed file equals what the generator writes.
    let stale = false
    for (const [path, expected] of files) {
      // The committed file, or an empty string when it is missing.
      let actual = ''
      try {
        actual = readFileSync(path, 'utf8')
      } catch {
        // Missing: the comparison below fails.
      }
      if (actual !== expected) {
        console.error(`${path.slice(root.length + 1)} is out of date: run \`npm run gen:llms\`.`)
        stale = true
      }
    }
    if (stale) process.exit(1)
    console.log('llms.txt, sitemap.xml and robots.txt are current.')
  } else {
    for (const [path, expected] of files) writeFileSync(path, expected)
    console.log('Wrote public/llms.txt, public/sitemap.xml and public/robots.txt')
  }
}
