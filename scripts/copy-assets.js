// Copies the bundled fonts and icons (from node_modules) into src/assets so the app works offline.
// Run with: npm run assets
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const nm = path.join(root, 'node_modules');
const out = path.join(root, 'src', 'assets');
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
fs.mkdirSync(path.join(out, 'icons'), { recursive: true });

const fonts = [
  ['@fontsource/newsreader', ['newsreader-latin-400-italic', 'newsreader-latin-500-normal', 'newsreader-latin-600-normal']],
  ['@fontsource/plus-jakarta-sans', ['plus-jakarta-sans-latin-400-normal', 'plus-jakarta-sans-latin-500-normal', 'plus-jakarta-sans-latin-600-normal', 'plus-jakarta-sans-latin-700-normal']],
  ['@fontsource/jetbrains-mono', ['jetbrains-mono-latin-400-normal', 'jetbrains-mono-latin-500-normal', 'jetbrains-mono-latin-600-normal']],
];
const licenses = [];
for (const [pkg, files] of fonts) {
  for (const f of files) fs.copyFileSync(path.join(nm, pkg, 'files', `${f}.woff2`), path.join(out, 'fonts', `${f}.woff2`));
  licenses.push(`===== ${pkg} =====\n${fs.readFileSync(path.join(nm, pkg, 'LICENSE'), 'utf8')}`);
}
fs.writeFileSync(path.join(out, 'fonts', 'LICENSE-OFL.txt'), licenses.join('\n\n'));

const icons = ['keyboard', 'content_paste', 'menu_book', 'shuffle', 'history', 'content_copy', 'arrow_forward', 'download', 'data_object', 'delete', 'star', 'replay', 'bookmark_add', 'edit', 'person', 'add', 'code', 'close', 'group', 'lock', 'check', 'school', 'flag', 'speed', 'bolt', 'target', 'check_circle', 'local_fire_department', 'schedule', 'workspace_premium', 'translate', 'verified', 'auto_stories', 'upload_file', 'settings_backup_restore', 'volume_up', 'volume_off', 'text_increase', 'text_decrease', 'notifications', 'trending_up', 'timer', 'palette', 'format_quote', 'fact_check', 'lock_open'];
for (const i of icons) fs.copyFileSync(path.join(nm, '@material-symbols/svg-400/outlined', `${i}.svg`), path.join(out, 'icons', `${i}.svg`));
fs.copyFileSync(path.join(nm, '@material-symbols/svg-400/LICENSE'), path.join(out, 'icons', 'LICENSE-Apache-2.0.txt'));

console.log(`Copied ${fonts.reduce((n, [, f]) => n + f.length, 0)} fonts and ${icons.length} icons to src/assets`);
