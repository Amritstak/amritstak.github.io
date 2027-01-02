import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { instruments } from "../src/catalog.js";
import { createPageMetadata, renderStockPage, siteUrl, stockPagePath } from "../src/seo.js";

const projectDirectory = fileURLToPath(new URL("../", import.meta.url));
const outputDirectory = path.join(projectDirectory, "dist");
const template = await readFile(path.join(outputDirectory, "index.html"), "utf8");
const stocks = instruments.filter((instrument) => instrument.category === "Shares");

for (const instrument of stocks) {
  if (!/^[a-z0-9-]+$/.test(instrument.id)) {
    throw new Error(`Stock id cannot be used as a URL segment: ${instrument.id}`);
  }
  const outputPath = path.join(outputDirectory, stockPagePath(instrument).slice(1), "index.html");
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, renderStockPage(template, createPageMetadata(instrument)));
}

const stockUrls = stocks.map((instrument) => createPageMetadata(instrument).url);
const sitemapUrls = [siteUrl, ...stockUrls]
  .map((url) => `  <url><loc>${url}</loc></url>`)
  .join("\n");
await writeFile(
  path.join(outputDirectory, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`,
);
await writeFile(
  path.join(outputDirectory, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${new URL("sitemap.xml", siteUrl).href}\n`,
);
