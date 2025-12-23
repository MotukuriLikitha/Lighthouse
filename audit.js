/**
 * audit.js
 * Playwright + Lighthouse Performance Audit
 * Node 18+ / 22+ Compatible (ESM)
 */

import { chromium } from "playwright";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import { flow } from "./urls.js";
import { lighthouseOptions } from "./lighthouse-config.js";

/* ------------------------------------------------------------------ */
/* Setup paths */
/* ------------------------------------------------------------------ */

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const RUN_ID = new Date().toISOString().replace(/[:.]/g, "-");
const REPORT_DIR = path.join(__dirname, "reports", RUN_ID);
const ASSETS_DIR = path.join(REPORT_DIR, "assets");

fs.mkdirSync(ASSETS_DIR, { recursive: true });

console.log("🚀 Starting audit...");
console.log(`📁 Reports: ${REPORT_DIR}`);

/* ------------------------------------------------------------------ */
/* Launch Chrome for Lighthouse */
/* ------------------------------------------------------------------ */

const chrome = await chromeLauncher.launch({
  chromeFlags: ["--headless", "--disable-gpu"]
});

const lighthouseConfig = {
  ...lighthouseOptions,
  port: chrome.port,
  output: "html",
  logLevel: "silent"
};

/* ------------------------------------------------------------------ */
/* Launch Playwright */
/* ------------------------------------------------------------------ */

const browser = await chromium.launch({
  headless: true
});

const context = await browser.newContext({
  viewport: { width: 1366, height: 900 }
});

const page = await context.newPage();

/* ------------------------------------------------------------------ */
/* Helpers */
/* ------------------------------------------------------------------ */

const results = [];

async function runLighthouseAudit(pageName, pageUrl) {
  const result = await lighthouse(pageUrl, lighthouseConfig);

  const reportPath = path.join(REPORT_DIR, `${pageName}.html`);
  fs.writeFileSync(reportPath, result.report);

  const audits = result.lhr.audits;

  return {
    performance: Math.round(result.lhr.categories.performance.score * 100),
    fcp: audits["first-contentful-paint"].displayValue,
    lcp: audits["largest-contentful-paint"].displayValue,
    si: audits["speed-index"].displayValue,
    cls: audits["cumulative-layout-shift"].displayValue,
    tbt: audits["total-blocking-time"].displayValue
  };
}

/* ------------------------------------------------------------------ */
/* Main Flow */
/* ------------------------------------------------------------------ */

for (const step of flow) {
  console.log(`📍 ${step.name}`);

  await step.action(page);

  if (step.waitFor) {
    await page.waitForSelector(step.waitFor, { timeout: 60000 });
  }

  const screenshotPath = path.join(
    ASSETS_DIR,
    `${step.name}.png`
  );

  await page.screenshot({
    path: screenshotPath,
    fullPage: true
  });

  const metrics = await runLighthouseAudit(step.name, page.url());

  results.push({
    name: step.name,
    url: page.url(),
    screenshot: `assets/${step.name}.png`,
    report: `${step.name}.html`,
    ...metrics
  });
}

/* ------------------------------------------------------------------ */
/* Generate Master Dashboard */
/* ------------------------------------------------------------------ */

const dashboardHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <title>Lighthouse Performance Dashboard</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      background: #f5f7fb;
      margin: 0;
      padding: 20px;
    }
    h1 {
      text-align: center;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 20px;
    }
    .card {
      background: #fff;
      border-radius: 12px;
      box-shadow: 0 4px 10px rgba(0,0,0,.1);
      overflow: hidden;
    }
    .card img {
      width: 100%;
      height: 200px;
      object-fit: cover;
    }
    .content {
      padding: 16px;
    }
    .score {
      font-size: 32px;
      font-weight: bold;
      color: #0c63e4;
    }
    .metrics {
      font-size: 14px;
      margin: 8px 0;
    }
    .metrics div {
      margin: 4px 0;
    }
    .links a {
      margin-right: 10px;
      text-decoration: none;
      color: #0c63e4;
      font-weight: bold;
    }
  </style>
</head>
<body>

<h1>⚡ Lighthouse Performance Dashboard</h1>

<div class="grid">
  ${results
    .map(
      r => `
      <div class="card">
        <img src="${r.screenshot}" />
        <div class="content">
          <div class="score">${r.performance}</div>
          <strong>${r.name}</strong>
          <div class="metrics">
            <div>FCP: ${r.fcp}</div>
            <div>LCP: ${r.lcp}</div>
            <div>Speed Index: ${r.si}</div>
            <div>CLS: ${r.cls}</div>
            <div>TBT: ${r.tbt}</div>
          </div>
          <div class="links">
            <a href="${r.report}" target="_blank">View Report</a>
          </div>
        </div>
      </div>
    `
    )
    .join("")}
</div>

</body>
</html>
`;

fs.writeFileSync(path.join(REPORT_DIR, "index.html"), dashboardHtml);

/* ------------------------------------------------------------------ */
/* Cleanup */
/* ------------------------------------------------------------------ */

await browser.close();
await chrome.kill();

console.log("✅ Audit completed successfully");
