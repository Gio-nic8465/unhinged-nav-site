import fs from "node:fs/promises";
import path from "node:path";
const source = process.cwd();
const site = path.resolve(source, "..", "site");
const pub = path.join(site, "public");
await fs.mkdir(pub, { recursive: true });
const files = [
  "404.html", "8f1c6d2a9b7043e5a6d19c8f2b47e530.txt", "index.html",
  "marketing-events.js", "robots.txt", "seo.css", "showcase.js",
  "sitemap.xml", "unhinged-metallic-logo.png"
];
const dirs = [
  "account-deletion", "android-beta", "features", "iphone", "media",
  "philosophy", "privacy", "review/navigation", "safety", "terms", "voice-navigation"
];
for (const file of files) await fs.copyFile(path.join(source, file), path.join(pub, file));
for (const dir of dirs) await fs.cp(path.join(source, dir), path.join(pub, dir), { recursive: true, force: true });
const sitemap = path.join(pub, "sitemap.xml");
let xml = await fs.readFile(sitemap, "utf8");
xml = xml.replace(/<lastmod>2026-09-20<\/lastmod>/g, "<lastmod>2026-12-15</lastmod>");
await fs.writeFile(sitemap, xml);
await fs.mkdir(path.join(site, "src"), { recursive: true });
const workerSource = `export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
`;
await fs.writeFile(path.join(site, "src", "index.js"), workerSource);
const config = {
  name: "unhinged-nav-site",
  main: "src/index.js",
  compatibility_date: "2026-12-15",
  workers_dev: true,
  preview_urls: false,
  assets: {
    directory: "./public",
    binding: "ASSETS",
    not_found_handling: "404-page",
    html_handling: "auto-trailing-slash"
  }
};
await fs.writeFile(path.join(site, "wrangler.jsonc"), JSON.stringify(config, null, 2));
async function walk(dir) {
  let count = 0, bytes = 0;
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const child = await walk(file);
      count += child.count;
      bytes += child.bytes;
    } else {
      count += 1;
      bytes += (await fs.stat(file)).size;
    }
  }
  return { count, bytes };
}
const total = await walk(pub);
console.log(JSON.stringify({
  site, pub, files: files.length, directories: dirs.length,
  assetFiles: total.count, totalBytes: total.bytes, config
}, null, 2));
