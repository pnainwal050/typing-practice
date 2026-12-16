# Download website

The source of the Typing Practice download page: landing page, features, screenshots, download buttons with checksums, a guide for the Windows SmartScreen warning, About and FAQ.

The app itself lives in [pnainwal050/typing-practice](https://github.com/pnainwal050/typing-practice). The page is built from there: copy these files into its `Webpage/` folder, then run `npm run site` (it uses `scripts/build-site.js` from that repo).

| File | What it is |
|---|---|
| `index.html` | The page. `{{VERSION}}`, `{{SETUP_URL}}` and the other `{{...}}` values are filled in by the build. |
| `site.css`, `site.js` | Styles (bento & pastel design, light only) and the page scripts: try-typing demo, screenshot tabs, copy buttons |
| `screens/` | App screenshots. Retake them with `npm run site:shots` after changing the app's look. |
| `site.config.json` | Your GitHub repository and where the download links point |

## Build

`npm run dist` builds the app and then the website, into `dist/website/`.
To rebuild only the page (for example after editing the text), run `npm run site`.

The build adds the file sizes and the SHA-256 checksums of
`dist/Typing-Practice-Setup-<version>.exe` and `dist/Typing-Practice-Portable-<version>.exe`, and writes `SHA256SUMS.txt`.

## Settings (`site.config.json`)

```json
{
  "githubRepo": "https://github.com/pnainwal050/typing-practice",
  "downloads": "github-release"
}
```

- `githubRepo`: your public repository. Used for the "Source code", "Releases" and "Report a problem" links.
- `downloads`:
  - `"github-release"` (default): the buttons link to `<repo>/releases/download/v<version>/<file>`. The installers are over 100 MB, which is too big for a GitHub repository or GitHub Pages, but fine for a GitHub release.
  - `"local"`: the two `.exe` files are copied into `dist/website/downloads/`. Use this if you host the page and the files on your own server.

## Publish a new version

1. Raise `"version"` in `package.json`, then run `npm run dist`.
2. On GitHub, open **Releases → Draft a new release**. Create the tag `v<version>` (for example `v1.0.0`). Upload both `.exe` files from `dist/` and `dist/website/SHA256SUMS.txt`, then publish.
3. Upload the contents of `dist/website/` to your host. With GitHub Pages: put them in a `docs/` folder or a `gh-pages` branch of the repository, then turn on Pages under **Settings → Pages**.
4. Open the page and click both download buttons to check the links.
