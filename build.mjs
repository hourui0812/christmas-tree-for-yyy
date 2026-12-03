import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
const root = new URL('.', import.meta.url);
const result = await build({entryPoints:[new URL('src/app.js',root).pathname],bundle:true,minify:true,format:'iife',target:['es2020'],write:false,legalComments:'inline'});
let css=await readFile(new URL('src/style.css',root),'utf8');
for(const [file,style] of [['serif.ttf','normal'],['serif-italic.ttf','italic']]){
  const font=await readFile(new URL('assets/'+file,root));
  css=`@font-face{font-family:NoelSerif;font-style:${style};font-weight:400;font-display:swap;src:url(data:font/ttf;base64,${font.toString('base64')}) format('truetype')}\n`+css;
}
let html=await readFile(new URL('src/template.html',root),'utf8');
html=html.replace('/* STYLES */',()=>css).replace('/* SCRIPT */',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
const notices=await readFile(new URL('THIRD_PARTY_NOTICES.txt',root),'utf8');
html=html.replace('</head>',()=>`<!--\n${notices.replace(/-->/g,'-- >')}\n-->\n</head>`);
html=html.replace(/[\t ]+$/gm,'');
await writeFile(new URL('index.html',root),html);
await mkdir(new URL('dist/',root),{recursive:true});
await writeFile(new URL('dist/index.html',root),html);
console.log(`Built offline index.html (${(Buffer.byteLength(html)/1024/1024).toFixed(2)} MB)`);
