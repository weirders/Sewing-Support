// Joins the files in src/ into one self-contained index.html:  node build.mjs
import fs from 'node:fs';
const dir = new URL('./src/', import.meta.url), read = f => fs.readFileSync(new URL(f, dir), 'utf8');
const js = ['store', 'fuzzy', 'stitches', 'pages', 'shapes', 'model', 'fit', 'edges', 'auto', 'pdf', 'project', 'app'].map(f => read(f + '.js')).join('\n').replace('//BOARD', () => read('board.js')).replace('//FITVIEW', () => read('fitview.js')).replace('//IMPORT', () => read('import.js')).replace('//PROJECT', () => read('projectview.js')).replaceAll('</script', '<\\/script');
const html = read('shell.html').replace('/*CSS*/', () => read('style.css')).replace('/*JS*/', () => `'use strict';\n{\n${js}\n}\n`);
fs.writeFileSync(new URL('./index.html', import.meta.url), html);
console.log('index.html', Math.round(html.length / 1024) + ' KB');
