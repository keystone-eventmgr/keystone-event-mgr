/**
 * Generates clean-URL .html route entrypoints in dist/ (copies of dist/index.html)
 * for every Expo Router page so static hosts with cleanUrls (e.g. Vercel) return
 * HTTP 200 on direct reload of any route across Mobile, Tablet, and Web.
 */
import fs from 'node:fs';
import path from 'node:path';

const appRoot = path.resolve(import.meta.dirname, '..');
const srcAppDir = path.join(appRoot, 'src', 'app');
const publicDir = path.join(appRoot, 'public');
const assetsDir = path.join(appRoot, 'assets');
const distDir = path.join(appRoot, 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');

if (!fs.existsSync(indexHtmlPath)) {
  console.error('dist/index.html not found; skipping SPA route HTML generation.');
  process.exit(1);
}

// Copy PWA manifest, service worker, and icons into dist/
if (fs.existsSync(publicDir)) {
  for (const file of fs.readdirSync(publicDir)) {
    fs.copyFileSync(path.join(publicDir, file), path.join(distDir, file));
  }
}
const appIcon = path.join(assetsDir, 'icon.png');
if (fs.existsSync(appIcon)) {
  fs.copyFileSync(appIcon, path.join(distDir, 'icon-192.png'));
  fs.copyFileSync(appIcon, path.join(distDir, 'icon-512.png'));
}

let indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
if (!indexHtml.includes('manifest.json')) {
  indexHtml = indexHtml.replace(
    '</head>',
    '  <link rel="manifest" href="/manifest.json" />\n  <meta name="apple-mobile-web-app-capable" content="yes" />\n  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />\n  <meta name="theme-color" content="#0F172A" />\n</head>'
  );
  fs.writeFileSync(indexHtmlPath, indexHtml, 'utf8');
}
const routes = new Set();

function walk(dir, urlSegments) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      // Expo Router strips route groups like (auth), (mobile), (admin) from URLs
      const isGroup = entry.name.startsWith('(') && entry.name.endsWith(')');
      walk(path.join(dir, entry.name), isGroup ? urlSegments : [...urlSegments, entry.name]);
    } else if (entry.isFile() && /\.(tsx|ts|jsx|js)$/.test(entry.name)) {
      const base = entry.name.replace(/\.(tsx|ts|jsx|js)$/, '');
      if (base === '_layout' || base === '+not-found' || base.startsWith('[')) continue;
      if (base === 'index') {
        if (urlSegments.length > 0) routes.add(urlSegments.join('/'));
      } else {
        routes.add([...urlSegments, base].join('/'));
      }
    }
  }
}

walk(srcAppDir, []);

for (const route of routes) {
  const targetHtml = path.join(distDir, `${route}.html`);
  fs.mkdirSync(path.dirname(targetHtml), { recursive: true });
  fs.writeFileSync(targetHtml, indexHtml, 'utf8');
}

console.log(`Generated ${routes.size} SPA route HTML files in dist/`);
