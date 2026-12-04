/* eslint-disable @typescript-eslint/no-require-imports */
// Usage: node scripts/snap.js http://localhost:3000
const fs = require("node:fs/promises");
const path = require("node:path");

async function main() {
  const baseUrl = process.argv[2];
  if (!baseUrl) throw new Error("Usage: node scripts/snap.js http://localhost:3000");

  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch (error) {
    if (error.code === "MODULE_NOT_FOUND") throw new Error("Playwright is required: install playwright and its Chromium browser.");
    throw error;
  }

  const outputDir = path.join(__dirname, "..", ".tmp-snaps");
  await fs.mkdir(outputDir, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const [device, viewport] of Object.entries({ desktop: { width: 1280, height: 800 }, mobile: { width: 390, height: 844 } })) {
      const context = await browser.newContext({ viewport });
      try {
        const page = await context.newPage();
        for (const [name, route] of [["home", "/"], ["orders", "/orders"], ["admin", "/admin"]]) {
          await page.goto(new URL(route, baseUrl).href, { waitUntil: "networkidle" });
          await page.screenshot({ path: path.join(outputDir, `${name}-${device}.png`), fullPage: true });
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
