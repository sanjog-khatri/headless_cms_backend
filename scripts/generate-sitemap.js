'use strict';

/**
 * Post-deploy hook: writes the freshly generated sitemap.xml to disk
 * (e.g. into the Next.js frontend's /public dir if this repo is checked
 * out alongside it), or pings a frontend revalidation endpoint.
 *
 * Usage:
 *   node scripts/generate-sitemap.js                      # prints to stdout
 *   node scripts/generate-sitemap.js ../frontend/public    # writes to file
 */

const fs = require('fs');
const path = require('path');
const { generateSitemap } = require('../src/modules/seo/sitemap.service');
const { closePool } = require('../src/config/database');

async function main() {
  const outputDir = process.argv[2];
  const xml = await generateSitemap();

  if (outputDir) {
    const outPath = path.join(outputDir, 'sitemap.xml');
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(outPath, xml);
    console.log(`[generate-sitemap] wrote ${outPath}`);
  } else {
    process.stdout.write(xml);
  }
}

main()
  .then(() => closePool())
  .catch((err) => {
    console.error('[generate-sitemap] failed:', err);
    process.exitCode = 1;
    return closePool();
  });
