/*
 * Prints the Kruti Dev 010 (Remington Gail) keyboard chart (src/hindi-chart.js) to a PDF.
 * Run with: npm run chart   (uses Electron to print, so Hindi letters join correctly)
 * Output: Kruti-Dev-010-Keyboard-Chart.pdf in the project folder.
 */
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { html } = require('../src/hindi-chart.js');

const OUT = path.join(__dirname, '..', 'Kruti-Dev-010-Keyboard-Chart.pdf');


app.whenReady().then(async () => { try {
  const tmp = path.join(os.tmpdir(), `kruti-chart-${process.pid}.html`);
  fs.writeFileSync(tmp, html(), 'utf8');
  const win = new BrowserWindow({ show: false, width: 1400, height: 1000 });
  await win.loadFile(tmp);
  const pdf = await win.webContents.printToPDF({ pageSize: 'A4', landscape: true, printBackground: true, preferCSSPageSize: true });
  fs.writeFileSync(OUT, pdf);
  fs.rmSync(tmp, { force: true });
  console.log(`Wrote ${OUT} (${Math.round(pdf.length / 1024)} KB)`);
  } catch (e) { console.error('CHART FAILED:', e.stack || e); }
  app.exit(0);
});
