// Builds ../point-of-you-pitch.html: one file with the deck, three.js and the recordings inside.
// Run from this folder: node build.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url)), f = (p) => path.join(here, p);
// esbuild comes from this folder's own install (npm install). On the machine the deck was first built on,
// it was borrowed from another deck's folder, so the build needed no network on the day.
const esbuild = await import("esbuild").catch(() => import(process.env.ESBUILD ?? "/Users/yuzhihao/Documents/GitHub/cambridge-thinklab/docs/slides/otherwise-pitch/node_modules/esbuild/lib/main.js"));
const { build } = esbuild.default ?? esbuild;

const js = (await build({ entryPoints: [f("src/deck.js")], bundle: true, minify: true, write: false, format: "iife", target: "es2022" }))
  .outputFiles[0].text.replaceAll("</script", "<\\/script");
const css = fs.readFileSync(f("src/viewport-base.css"), "utf8") + fs.readFileSync(f("src/style.css"), "utf8");
const clips = ["call", "differ", "prof", "next"].filter((k) => fs.existsSync(f(`clips/${k}.mp4`)));
const stored = clips.map((k) => `<script type="text/plain" data-clip="${k}">${fs.readFileSync(f(`clips/${k}.mp4`)).toString("base64")}</script>`).join("\n");

// Function replacements, so a "$" inside the code or a recording is never read as a pattern.
const html = fs.readFileSync(f("src/index.html"), "utf8")
  .replace("/*CSS*/", () => css)
  .replace("<!--CLIPS-->", () => stored)
  .replace("/*JS*/", () => js);
const out = f("../point-of-you-pitch.html");
fs.writeFileSync(out, html);
console.log(out, (fs.statSync(out).size / 1e6).toFixed(1) + " MB,", clips.length ? "recordings: " + clips.join(", ") : "no recordings yet");
