import {createHash} from 'node:crypto';
import fs from 'node:fs';import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const assetPath=p=>fileURLToPath(new URL(p,root));
assert.equal(assetPath('css/app.css?v=148'),assetPath('css/app.css'));
assert.equal(assetPath('css/app.css#theme'),assetPath('css/app.css'));
assert.ok(!fs.existsSync(assetPath('css/__missing_asset__.css?v=148')));
const sw=fs.readFileSync('sw.js','utf8');for(const [,p] of sw.matchAll(/'\.\/([^']+)'/g))assert.ok(fs.existsSync(assetPath(p)),'Missing PWA asset: '+p);
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));for(const i of manifest.icons)assert.ok(fs.existsSync(assetPath(i.src)),'Missing icon: '+i.src);

assert.match(sw,/const MARKET_CACHE=/);
assert.match(sw,/if\(!publicMarket\)return/);
assert.match(sw,/\|\|Response\.error\(\)\)\)/);

// Keep local PDF parsing on a patched parser/worker pair and apply a script policy to both entry points.
const pdf=fs.readFileSync(assetPath('js/vendor/pdf.min.mjs'),'utf8');
const pdfWorker=fs.readFileSync(assetPath('js/vendor/pdf.worker.min.mjs'),'utf8');
assert.ok(pdf.includes('6.5.438')&&pdfWorker.includes('6.5.438'));
for(const page of ['index.html','recovery.html']){
 const html=fs.readFileSync(assetPath(page),'utf8');
 assert.match(html,/http-equiv="Content-Security-Policy"/);
 assert.match(html,/script-src 'self'/);
 assert.doesNotMatch(html,/script-src[^;]*unsafe-(inline|eval)/);
}

const shell=sw.match(/const APP_SHELL = \[([\s\S]*?)\];/)[1];
const paths=[...shell.matchAll(/'(\.\/[^']+)'/g)].map(([,path])=>path);
const hashes=JSON.parse(sw.match(/^const SHELL_SHA256 = (.*);$/m)[1]);
assert.deepEqual(Object.keys(hashes),paths);
for(const path of paths)assert.equal(hashes[path],createHash('sha256').update(fs.readFileSync(assetPath(path))).digest('hex'),path);

assert.match(fs.readFileSync(assetPath('index.html'),'utf8'),/connect-src[^;]*https:\/\/jhapankajkumararun\.github\.io\/MutualFundDataHub\//);
