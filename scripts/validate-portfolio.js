// Vérifications du portfolio
//   --mode=lint : structure HTML (balises, id en double, alt, liens externes, cibles des modales)
//   --mode=test : fichiers requis et ressources locales référencées (index + sections + CSS)
const fs = require("node:fs");
const path = require("node:path");

const modeArg = process.argv.find((arg) => arg.startsWith("--mode="));
const mode = modeArg ? modeArg.split("=")[1] : "test";

const rootDir = process.cwd();
const read = (relativePath) => fs.readFileSync(path.join(rootDir, relativePath), "utf8");

const requiredFiles = [
  "index.html",
  "css/style.css",
  "css/bootstrap.min.css",
  "css/all.min.css",
  "js/main.js",
  "js/bootstrap.bundle.min.js",
  "robots.txt",
  "sitemap.xml",
];

const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);

function sectionFiles() {
  return fs
    .readdirSync(path.join(rootDir, "sections"))
    .filter((file) => file.endsWith(".html"))
    .map((file) => `sections/${file}`);
}

// La page telle qu'elle est servie : index.html avec les sections insérées.
function assembledPage() {
  return read("index.html").replace(/<div data-section="([^"]+)"><\/div>/g, (m, p) => read(p));
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

// ---------- LINT ----------
function lintFile(name, html, errors) {
  const clean = html.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " "));

  // Équilibre des balises
  const stack = [];
  const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  let match;
  while ((match = tagRegex.exec(clean))) {
    const tag = match[1].toLowerCase();
    if (VOID_TAGS.has(tag)) continue;
    const line = lineOf(clean, match.index);
    if (match[0].startsWith("</")) {
      const top = stack.pop();
      if (!top || top.tag !== tag) {
        errors.push(`${name}:${line} </${tag}> ne correspond pas à <${top ? top.tag : "?"}> (ligne ${top ? top.line : "?"})`);
        if (top) stack.push(top);
      }
    } else if (!match[0].endsWith("/>")) {
      stack.push({ tag, line });
    }
  }
  stack.forEach((t) => errors.push(`${name}:${t.line} <${t.tag}> jamais fermée`));

  // Attributs collés (ex. rel="stylesheet"href=...)
  for (const m of clean.matchAll(/="[^"]*"[a-zA-Z]/g)) {
    errors.push(`${name}:${lineOf(clean, m.index)} attributs collés sans espace`);
  }
  // Images sans alt
  for (const m of clean.matchAll(/<img\b(?![^>]*\balt=)[^>]*>/g)) {
    errors.push(`${name}:${lineOf(clean, m.index)} <img> sans attribut alt`);
  }
  // Liens target=_blank sans rel=noopener
  for (const m of clean.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)) {
    if (!/rel="[^"]*noopener/.test(m[0])) {
      errors.push(`${name}:${lineOf(clean, m.index)} target="_blank" sans rel="noopener"`);
    }
  }
}

function lintPage(errors) {
  const page = assembledPage();

  // id en double sur la page assemblée
  const ids = new Map();
  for (const m of page.matchAll(/\sid="([^"]+)"/g)) {
    ids.set(m[1], (ids.get(m[1]) || 0) + 1);
  }
  ids.forEach((count, id) => {
    if (count > 1) errors.push(`id="${id}" utilisé ${count} fois sur la page`);
  });

  // Cibles internes (#ancre, data-bs-target) existantes
  const targets = [
    ...[...page.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]),
    ...[...page.matchAll(/data-bs-target="#([^"]+)"/g)].map((m) => m[1]),
  ];
  new Set(targets).forEach((id) => {
    if (!ids.has(id)) errors.push(`Cible #${id} introuvable sur la page`);
  });

  // Modales jamais ouvertes
  for (const m of page.matchAll(/<div class="modal[^"]*" id="([^"]+)"/g)) {
    if (!targets.includes(m[1])) errors.push(`Modale #${m[1]} jamais ouverte (aucun bouton ne la cible)`);
  }
}

// ---------- TEST ----------
function isLocal(url) {
  return !/^(https?:|mailto:|tel:|#|data:|\/\/)/.test(url);
}

function testAssets(errors) {
  requiredFiles.forEach((file) => {
    if (!fs.existsSync(path.join(rootDir, file))) errors.push(`Fichier requis introuvable: ${file}`);
  });

  const htmlFiles = ["index.html", ...sectionFiles()];
  if (htmlFiles.length === 1) errors.push("Aucun fichier de section HTML détecté dans sections/.");

  htmlFiles.forEach((file) => {
    const html = read(file);
    for (const m of html.matchAll(/(?:src|href|data-section)\s*=\s*"([^"]+)"/g)) {
      const url = m[1].trim();
      if (!isLocal(url)) continue;
      const clean = url.split("?")[0].split("#")[0];
      if (!fs.existsSync(path.join(rootDir, clean))) {
        errors.push(`${file}: ressource locale manquante → ${url}`);
      }
    }
  });

  // url(...) du CSS personnalisé
  const css = read("css/style.css");
  for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
    const url = m[1];
    if (!isLocal(url)) continue;
    if (!fs.existsSync(path.join(rootDir, "css", url.split("?")[0].split("#")[0]))) {
      errors.push(`css/style.css: ressource manquante → ${url}`);
    }
  }
}

function run() {
  const errors = [];
  if (mode === "lint") {
    [ "index.html", ...sectionFiles() ].forEach((file) => lintFile(file, read(file), errors));
    lintPage(errors);
  } else {
    testAssets(errors);
  }

  const label = mode === "lint" ? "LINT" : "TEST";
  if (errors.length) {
    console.error(`❌ ${label}: ${errors.length} problème(s) détecté(s) :`);
    errors.forEach((e) => console.error(`  - ${e}`));
    process.exit(1);
  }
  console.log(`✅ ${label}: vérifications portfolio passées avec succès.`);
}

run();
