'use strict';
/*
 * Builds the download website into dist/website/ (runs after `npm run dist`, or alone with `npm run site`).
 * Source: Webpage/ (index.html, site.css, site.js, screens/, media/, site.config.json).
 * Fills in the version, the installer and portable file names, their sizes and SHA-256 checksums,
 * and the download links (GitHub release or files copied next to the page).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const src = path.join(root, 'Webpage');
const dist = path.join(root, 'dist');
const out = path.join(dist, 'website');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const config = JSON.parse(fs.readFileSync(path.join(src, 'site.config.json'), 'utf8'));
const version = pkg.version;

// Same names as build.nsis.artifactName / build.portable.artifactName in package.json.
const fileName = (pattern) => pattern.replace('${version}', version).replace('${ext}', 'exe');
const files = {
  SETUP: fileName(pkg.build.nsis.artifactName),
  PORTABLE: fileName(pkg.build.portable.artifactName),
};

const repo = String(config.githubRepo || '').trim().replace(/\/+$/, '').replace(/\.git$/, '');
const repoOk = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(repo);
const useRelease = repoOk && config.downloads !== 'local';
const warnings = [];
if (!repoOk) warnings.push('Webpage/site.config.json: set "githubRepo" to your public repository, e.g. https://github.com/your-name/typing-practice');

// Fonts and icons used by Webpage/site.css (from node_modules, so the page needs no font or icon CDN).
const FONTS = { fredoka: [500, 600, 700], 'noto-sans': [400, 600, 700], 'spline-sans-mono': [500] };
const ICONS = ['download', 'folder_zip', 'keyboard', 'translate', 'verified', 'timer', 'menu_book', 'upload_file', 'local_fire_department', 'monitoring', 'group', 'volunteer_activism', 'lock', 'code', 'language'];

const sha256 = (file) => new Promise((resolve, reject) => {
  const h = crypto.createHash('sha256');
  fs.createReadStream(file).on('data', (d) => h.update(d)).on('end', () => resolve(h.digest('hex').toUpperCase())).on('error', reject);
});
const mb = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function copyDir(from, to, filter = () => true) {
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from)) {
    const a = path.join(from, f);
    if (fs.statSync(a).isDirectory()) copyDir(a, path.join(to, f), filter);
    else if (filter(f)) fs.copyFileSync(a, path.join(to, f));
  }
}

(async () => {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const values = {
    VERSION: version,
    YEAR: String(new Date().getFullYear()),
    BUILD_DATE: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    REPO_URL: repoOk ? repo : 'https://github.com/',
  };
  const sums = [];
  for (const [key, name] of Object.entries(files)) {
    const file = path.join(dist, name);
    values[`${key}_NAME`] = name;
    if (fs.existsSync(file)) {
      values[`${key}_SIZE`] = mb(fs.statSync(file).size);
      values[`${key}_SHA`] = await sha256(file);
      values[`${key}_SHA_SHORT`] = `${values[`${key}_SHA`].slice(0, 8)}…${values[`${key}_SHA`].slice(-8)}`;
      sums.push(`${values[`${key}_SHA`].toLowerCase()}  ${name}`);
    } else {
      values[`${key}_SIZE`] = 'not built yet';
      values[`${key}_SHA`] = 'Run npm run dist to fill this in';
      values[`${key}_SHA_SHORT`] = 'not built yet';
      warnings.push(`dist/${name} not found: run "npm run dist" first (the page shows no size or checksum).`);
    }
    if (useRelease) {
      // Upload both .exe files to a GitHub release tagged v<version>.
      values[`${key}_URL`] = `${repo}/releases/download/v${version}/${encodeURIComponent(name)}`;
    } else {
      values[`${key}_URL`] = `downloads/${encodeURIComponent(name)}`;
      if (fs.existsSync(file)) {
        fs.mkdirSync(path.join(out, 'downloads'), { recursive: true });
        fs.copyFileSync(file, path.join(out, 'downloads', name));
      }
    }
  }

  // Page, with every {{KEY}} filled in.
  let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
  html = html.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => {
    if (!(k in values)) throw new Error(`Unknown placeholder ${m} in Webpage/index.html`);
    return esc(values[k]);
  });
  fs.writeFileSync(path.join(out, 'index.html'), html);
  fs.copyFileSync(path.join(src, 'site.css'), path.join(out, 'site.css'));
  fs.copyFileSync(path.join(src, 'site.js'), path.join(out, 'site.js'));
  if (sums.length) fs.writeFileSync(path.join(out, 'SHA256SUMS.txt'), sums.join('\n') + '\n');

  // Screenshots, fonts (Fredoka, Noto Sans, Spline Sans Mono; OFL), icons (Material Symbols; Apache 2.0) and the app icon.
  if (fs.existsSync(path.join(src, 'screens'))) copyDir(path.join(src, 'screens'), path.join(out, 'screens'));
  else warnings.push('Webpage/screens/ is missing: run "npm run site:shots" to take the screenshots.');
  if (fs.existsSync(path.join(src, 'media', 'hero.mp4'))) copyDir(path.join(src, 'media'), path.join(out, 'media'));
  else warnings.push('Webpage/media/ is missing: run "npm run site:video" to record the hero video.');
  const nm = path.join(root, 'node_modules');
  const fontDir = path.join(out, 'assets', 'fonts');
  fs.mkdirSync(fontDir, { recursive: true });
  for (const [pkgName, weights] of Object.entries(FONTS)) {
    for (const w of weights) {
      const f = `${pkgName}-latin-${w}-normal.woff2`;
      fs.copyFileSync(path.join(nm, '@fontsource', pkgName, 'files', f), path.join(fontDir, f));
    }
    fs.copyFileSync(path.join(nm, '@fontsource', pkgName, 'LICENSE'), path.join(fontDir, `LICENSE-${pkgName}.txt`));
  }
  const iconDir = path.join(out, 'assets', 'icons');
  fs.mkdirSync(iconDir, { recursive: true });
  for (const i of ICONS) fs.copyFileSync(path.join(nm, '@material-symbols', 'svg-400', 'outlined', `${i}.svg`), path.join(iconDir, `${i}.svg`));
  fs.copyFileSync(path.join(nm, '@material-symbols', 'svg-400', 'LICENSE'), path.join(iconDir, 'LICENSE-Apache-2.0.txt'));
  fs.copyFileSync(path.join(root, 'src', 'assets', 'icon.png'), path.join(out, 'assets', 'icon.png'));

  console.log(`Website written to ${path.relative(root, out)}${path.sep}index.html`);
  console.log(useRelease
    ? `Downloads link to ${repo}/releases/download/v${version}/ - upload ${files.SETUP} and ${files.PORTABLE} to a release tagged v${version}.`
    : 'Downloads are copied into dist/website/downloads/ (host them with the page).');
  for (const w of warnings) console.warn(`! ${w}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
