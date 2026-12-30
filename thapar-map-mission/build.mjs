// Joins the numbered game files in order, bundles them with three.js,
// and writes the finished offline game: index.html
import fs from 'node:fs';
import { build } from 'esbuild';

const isGame = (f) => /^\d\d.*\.js$/.test(f);

async function make() {
  const parts = fs.readdirSync('.').filter(isGame).sort();
  const code = parts.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const out = await build({
    stdin: { contents: code, resolveDir: '.', sourcefile: 'game.js' },
    bundle: true,
    minify: true,
    format: 'iife',
    write: false,
    logLevel: 'error',
  });
  const face = (name, weight, file) =>
    `@font-face{font-family:'${name}';font-weight:${weight};src:url(data:font/woff2;base64,${fs
      .readFileSync('node_modules/' + file)
      .toString('base64')})}\n`;
  const css =
    face('Poppins', 600, '@fontsource/poppins/files/poppins-latin-600-normal.woff2') +
    face('VT323', 400, '@fontsource/vt323/files/vt323-latin-400-normal.woff2') +
    face('Sixtyfour', 400, '@fontsource-variable/sixtyfour/files/sixtyfour-latin-full-normal.woff2') +
    fs.readFileSync('style.css', 'utf8') +
    fs.readFileSync('theme-mlsc.css', 'utf8');
  const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
  const page = fs
    .readFileSync('page.html', 'utf8')
    .replace('/*STYLE*/', () => css)
    .replace('/*GAME*/', () => js);
  fs.writeFileSync('index.html', page);
  console.log('index.html', (page.length / 1e6).toFixed(1), 'MB');
}

await make();
if (process.argv.includes('--watch')) {
  let timer;
  console.log('Watching. Refresh the browser after each save.');
  fs.watch('.', (_, f) => {
    if (!f || !(isGame(f) || f.endsWith('.css') || f === 'page.html' || f.startsWith('data-'))) return;
    clearTimeout(timer);
    timer = setTimeout(() => make().catch((e) => console.error(e.message)), 200);
  });
}
