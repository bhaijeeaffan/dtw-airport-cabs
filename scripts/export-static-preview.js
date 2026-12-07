const fs = require('node:fs');
const path = require('node:path');

const basePath = (process.env.STATIC_BASE_PATH || '/dtw-airport-cabs').replace(/\/$/, '');
const baseUrl = (process.env.STATIC_BASE_URL || `https://bhaijeeaffan.github.io${basePath}`).replace(/\/$/, '');
process.env.PREVIEW_MODE = 'true';
process.env.NODE_ENV = 'production';
process.env.BASE_URL = baseUrl;
process.env.SESSION_SECRET = 'github-pages-read-only-preview-secret';

const { app } = require('../src/app');
const { paths } = require('../src/controllers/site');
const { vehicles } = require('../src/data/site');
const outputDir = path.join(__dirname, '..', 'dist');

function outputPath(route) {
  const relative = route === '/' ? '' : route.replace(/^\/+|\/+$/g, '');
  return path.join(outputDir, relative, 'index.html');
}

function prefixRootPaths(html) {
  return html.replace(/(^|[\s"'=,(])\/(?!\/)/g, (_, before) => `${before}${basePath}/`);
}

function makeReadOnly(html) {
  return html.replace(/<form\b[^>]*(?:id=["']booking-form["']|action=["']\/contact["'])[^>]*>/gi, openingTag => {
    const booking = /id=["']booking-form["']/i.test(openingTag);
    const notice = booking
      ? 'Booking is disabled in this website preview.'
      : 'Contact form submissions are disabled in this website preview.';
    return `${openingTag.slice(0, -1)} inert aria-disabled="true"><p class="form-hint static-preview-note" role="note">${notice}</p>`;
  });
}

async function main() {
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });
  fs.cpSync(path.join(__dirname, '..', 'src', 'public'), outputDir, { recursive: true });

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const address = server.address();
  const origin = `http://127.0.0.1:${address.port}`;

  try {
    const routes = [
      ...Object.keys(paths),
      ...vehicles.map(vehicle => `/detroit-airport-luxury-cars/${vehicle.slug}/`)
    ];
    for (const route of routes) {
      const response = await fetch(new URL(route, origin));
      if (!response.ok) throw new Error(`Could not render ${route}: HTTP ${response.status}`);
      const html = prefixRootPaths(makeReadOnly(await response.text()));
      const destination = outputPath(route);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, html);
      console.log(`Rendered ${route}`);
    }

    const sitemapResponse = await fetch(new URL('/sitemap.xml', origin));
    if (!sitemapResponse.ok) throw new Error(`Could not render sitemap: HTTP ${sitemapResponse.status}`);
    fs.writeFileSync(path.join(outputDir, 'sitemap.xml'), await sitemapResponse.text());
    fs.writeFileSync(path.join(outputDir, 'robots.txt'), `User-agent: *\nAllow: /${basePath}/\n`);
    const notFound = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | DTW Airport Cabs</title><link rel="stylesheet" href="${basePath}/css/main.css"></head><body><main class="section"><div class="container empty-state"><h1>Page not found</h1><p>The page you requested could not be found.</p><a class="button" href="${basePath}/">Return to home</a></div></main></body></html>`;
    fs.writeFileSync(path.join(outputDir, '404.html'), notFound);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
