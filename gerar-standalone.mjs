import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'standalone-build';
let html = readFileSync(join(dir, 'index.html'), 'utf8');
html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, src) => {
  const js = readFileSync(join(dir, src), 'utf8').replace(/<\/script/gi, '<\\/script');
  return '<script type="module">' + js + '</script>';
});
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, href) => {
  return '<style>' + readFileSync(join(dir, href), 'utf8') + '</style>';
});
html = html.replace(/<link rel="icon"[^>]*>/g, '');
writeFileSync('Abrir-Vendra.html', html);
console.log('Arquivo Abrir-Vendra.html gerado.');
