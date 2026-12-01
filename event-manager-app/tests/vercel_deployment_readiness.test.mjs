import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(appDir, '..');

describe('Vercel Deployment Readiness Suite', () => {
  it('validates event-manager-app/vercel.json configuration', () => {
    const vercelConfigPath = path.join(appDir, 'vercel.json');
    assert.ok(fs.existsSync(vercelConfigPath), 'event-manager-app/vercel.json must exist');

    const raw = fs.readFileSync(vercelConfigPath, 'utf8');
    const config = JSON.parse(raw);

    assert.equal(config.outputDirectory, 'dist');
    assert.equal(config.cleanUrls, true);
    assert.ok(Array.isArray(config.rewrites), 'rewrites array must be present');

    // SPA fallback rule
    const spaRule = config.rewrites.find((r) => r.source === '/(.*)');
    assert.ok(spaRule, 'Must contain a catch-all rewrite rule for SPA routing');
    assert.equal(spaRule.destination, '/index.html');

    // Security and cache headers
    assert.ok(Array.isArray(config.headers), 'headers array must be present');
    const staticHeader = config.headers.find((h) => h.source.includes('static'));
    assert.ok(staticHeader, 'Must contain Cache-Control headers for static assets');
  });

  it('validates root-level vercel.json for monorepo / top-level deployments', () => {
    const rootVercelPath = path.join(rootDir, 'vercel.json');
    assert.ok(fs.existsSync(rootVercelPath), 'root vercel.json must exist');

    const config = JSON.parse(fs.readFileSync(rootVercelPath, 'utf8'));
    assert.ok(config.buildCommand.includes('event-manager-app'));
    assert.ok(config.outputDirectory.includes('event-manager-app/dist'));
  });

  it('validates package.json build script for Vercel automation', () => {
    const pkgPath = path.join(appDir, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

    assert.ok(pkg.scripts?.build, 'package.json must contain build script');
    assert.ok(pkg.scripts.build.includes('expo export --platform web'));
    assert.ok(pkg.scripts['build:web']);
  });

  it('verifies production build output dist/ exists with index.html', () => {
    const distPath = path.join(appDir, 'dist');
    assert.ok(fs.existsSync(distPath), 'dist/ directory must exist');

    const indexPath = path.join(distPath, 'index.html');
    assert.ok(fs.existsSync(indexPath), 'dist/index.html must exist');

    const htmlContent = fs.readFileSync(indexPath, 'utf8');
    assert.ok(htmlContent.includes('<div id="root">') || htmlContent.includes('<script'), 'dist/index.html must be valid HTML entry point');
  });
});
