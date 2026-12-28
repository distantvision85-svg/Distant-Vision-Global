import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();

test('PWA manifest is valid JSON with required installability fields', () => {
  const candidates = ['public/manifest.json', 'manifest.json', 'public/manifest.webmanifest', 'manifest.webmanifest'];
  const found = candidates.find((rel) => fs.existsSync(path.join(root, rel)));
  assert.ok(found, 'Expected a PWA manifest file');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, found), 'utf8'));
  assert.ok(manifest.name || manifest.short_name, 'Manifest must define name or short_name');
  assert.ok(manifest.start_url, 'Manifest must define start_url');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'Manifest must define icons');
});

test('Service worker passes Node syntax validation', () => {
  const candidates = ['public/sw.js', 'sw.js'];
  const found = candidates.find((rel) => fs.existsSync(path.join(root, rel)));
  assert.ok(found, 'Expected a same-origin sw.js file');
  execFileSync(process.execPath, ['--check', path.join(root, found)], { stdio: 'pipe' });
});

test('index.html allows accessible pinch-zoom', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!/user-scalable\s*=\s*no/i.test(html), 'Viewport must not block user-scalable');
  assert.ok(!/maximum-scale\s*=\s*1(\.0)?\b/i.test(html), 'Viewport must not lock maximum-scale=1');
});

test('Source files contain no hardcoded Google API keys', () => {
  const scanDirs = ['src', '.'];
  const keyRe = /AIzaSy[0-9A-Za-z_-]{25,}/;
  for (const dir of scanDirs) {
    const full = path.join(root, dir);
    if (!fs.existsSync(full)) continue;
    for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
      if (entry.isFile() && /\.(ts|tsx|js|jsx|html)$/.test(entry.name)) {
        const content = fs.readFileSync(path.join(full, entry.name), 'utf8');
        assert.ok(!keyRe.test(content), `Hardcoded API key detected in ${entry.name}`);
      }
    }
  }
});
