#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const HOST = 'games.rajchandra.me';
const INDEXNOW_KEY = 'b8e4c2a9f1d647389a5c0e2d7b4f6a1c';
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;

async function main() {
  const sitemapPath = path.join(ROOT, 'public', 'sitemap.xml');
  if (!fs.existsSync(sitemapPath)) {
    console.log('[indexnow] sitemap.xml not found, skipping ping.');
    return;
  }
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const urlList = Array.from(xml.matchAll(/<loc>(https:\/\/games\.rajchandra\.me[^<]+)<\/loc>/g)).map(
    (m) => m[1]
  );
  if (urlList.length === 0) {
    console.log('[indexnow] no canonical URLs found in sitemap.xml.');
    return;
  }

  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: HOST,
        key: INDEXNOW_KEY,
        keyLocation: KEY_LOCATION,
        urlList,
      }),
    });
    console.log(`[indexnow] submitted ${urlList.length} URLs -> HTTP ${res.status}`);
  } catch (err) {
    console.warn(`[indexnow] non-blocking ping warning: ${err?.message || err}`);
  }
}

main();
