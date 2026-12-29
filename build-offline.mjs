import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
const assets = ['/index.html','/manifest.webmanifest','/icon192.png','/icon512.png','/regions/index.json',
  ...readdirSync('dist/assets').filter(n=>/^(index-.*\.(js|css)|fa-solid-.*woff2)$/.test(n)).map(n=>'/assets/'+n)];
const hash=createHash('sha256');
for(const path of assets)hash.update(readFileSync('dist'+path));
const template=readFileSync('worker.js','utf8');
hash.update(template);
writeFileSync('dist/sw.js','const shell="geoclaim-app-'+hash.digest('hex').slice(0,14)+'", files='+JSON.stringify(assets)+';\n'+template);
