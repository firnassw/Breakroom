// Bundles Hub, Detektif Second Account, Game Kartu 24 Host, and Phone Buzzer into dist/
// Output: one self-contained HTML file per game (zero CDN, works offline).
import * as esbuild from 'esbuild';
import fs from 'node:fs';

// Conservative HTML minify: strip comments and collapse whitespace between
// tags. Inline <script>/<style> bodies are injected after this step, and the
// templates contain no <pre>/<textarea>, so visible text is unaffected.
function minifyHtml(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

async function bundleHtml({ entry, cssPath, htmlPath, outPath, replacements = [] }) {
  const [result, cssResult] = await Promise.all([
    esbuild.build({
      entryPoints: [entry],
      bundle: true,
      minify: true,
      treeShaking: true,
      format: 'iife',
      target: 'es2022',
      write: false,
      legalComments: 'eof',
      loader: { '.webp': 'dataurl', '.jpg': 'dataurl', '.png': 'dataurl' },
    }),
    esbuild.transform(fs.readFileSync(cssPath, 'utf8'), {
      loader: 'css',
      minify: true,
      target: 'es2022',
    }),
  ]);

  const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  let html = minifyHtml(fs.readFileSync(htmlPath, 'utf8'))
    .replace('/*CSS*/', () => cssResult.code)
    .replace('/*JS*/', () => js);
  for (const [token, value] of replacements) {
    html = html.replace(token, () => value);
  }

  fs.mkdirSync('dist', { recursive: true });
  fs.writeFileSync(outPath, html);
  console.log(`${outPath}  ${(fs.statSync(outPath).size / 1024).toFixed(1)} KB`);
}

const tkpDataUrl = `data:image/webp;base64,${fs.readFileSync('hub/src/tkp-preview.webp').toString('base64')}`;

await bundleHtml({
  entry: 'hub/src/main.js',
  cssPath: 'hub/src/style.css',
  htmlPath: 'hub/src/index.html',
  outPath: 'dist/index.html',
  replacements: [['/*TKP_PHOTO*/', tkpDataUrl]],
});

await bundleHtml({
  entry: 'src/main.js',
  cssPath: 'src/style.css',
  htmlPath: 'src/index.html',
  outPath: 'dist/detektif-second-account.html',
});

await bundleHtml({
  entry: 'game24/src/main.js',
  cssPath: 'game24/src/style.css',
  htmlPath: 'game24/src/index.html',
  outPath: 'dist/game-24.html',
});

await bundleHtml({
  entry: 'game24/src/buzz.js',
  cssPath: 'game24/src/buzz.css',
  htmlPath: 'game24/src/buzz.html',
  outPath: 'dist/buzz.html',
});
