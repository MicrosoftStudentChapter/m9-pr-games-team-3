// Joins the files in src/game in number order, bundles them with three.js,
// and writes one offline page: dist/index.html
import fs from 'node:fs';
import { build } from 'esbuild';

async function make() {
  const parts = fs
    .readdirSync('src/game')
    .filter((f) => f.endsWith('.js'))
    .sort();
  const code = parts.map((f) => fs.readFileSync('src/game/' + f, 'utf8')).join('\n');
  const out = await build({
    stdin: { contents: code, resolveDir: 'src', sourcefile: 'game.js' },
    bundle: true,
    minify: true,
    format: 'iife',
    write: false,
    logLevel: 'error',
  });
  const font = fs
    .readFileSync('node_modules/@fontsource/poppins/files/poppins-latin-600-normal.woff2')
    .toString('base64');
  const css =
    `@font-face{font-family:'Poppins';font-weight:600;src:url(data:font/woff2;base64,${font})}\n` +
    fs.readFileSync('src/style.css', 'utf8');
  const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const page = fs
    .readFileSync('src/index.html', 'utf8')
    .replace('/*STYLE*/', () => css)
    .replace('/*GAME*/', () => js);
  fs.mkdirSync('dist', { recursive: true });
  fs.writeFileSync('dist/index.html', page);
  console.log('dist/index.html', (page.length / 1e6).toFixed(1), 'MB');
}

await make();
if (process.argv.includes('--watch')) {
  let timer;
  console.log('Watching src. Refresh the browser after each save.');
  fs.watch('src', { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => make().catch((e) => console.error(e.message)), 200);
  });
}
