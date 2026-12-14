// Refresh the release manifest after editing any app-shell asset.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url),worker=new URL('sw.js',root);
const source=readFileSync(worker,'utf8');
const shell=source.match(/const APP_SHELL = \[([\s\S]*?)\];/)[1];
const paths=[...shell.matchAll(/'(\.\/[^']+)'/g)].map(([,path])=>path);
const entries=Object.fromEntries(paths.map(path=>[path,createHash('sha256').update(readFileSync(new URL(path,root))).digest('hex')]));
const marker='const SHELL_SHA256 = ';
const updated=source.replace(/^const SHELL_SHA256 = .*;$/m,marker+JSON.stringify(entries)+';');
if(!source.includes(marker))throw Error('Missing shell integrity marker');
if(process.argv.includes('--check')){
 if(updated!==source)throw Error('PWA shell content changed. Run node scripts/hash-pwa-shell.mjs.');
}else if(updated!==source)writeFileSync(worker,updated);
