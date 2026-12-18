// Writes the SHA-256 of the inline <script> in ../index.html (the preloader) into the CSP in ../.htaccess,
// so that script, and no other inline code, may run. Run by `npm run site` after copying the build.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const hashes = inline.map(s => `'sha256-${createHash('sha256').update(s).digest('base64')}'`).join(' ');
const file = new URL('.htaccess', root); const ht = readFileSync(file, 'utf8');
const next = ht.replace(/script-src 'self'[^;]*;/, `script-src 'self'${hashes ? ' ' + hashes : ''};`);
if (!/script-src 'self'/.test(ht)) throw new Error('.htaccess has no script-src to update');
writeFileSync(file, next);
console.log(`CSP: ${inline.length} inline script(s) allowed by hash`);
