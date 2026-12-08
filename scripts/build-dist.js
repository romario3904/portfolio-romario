const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const rootDir = process.cwd();
const distDir = path.join(rootDir, "dist");

// Les sections ne sont pas copiées : elles sont insérées directement dans index.html.
const itemsToCopy = ["css", "js", "assets", "webfonts", "robots.txt", "sitemap.xml"];

function ensureCleanDist() {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });
}

function copyRecursive(srcPath, destPath) {
  const stats = fs.statSync(srcPath);

  if (stats.isDirectory()) {
    fs.mkdirSync(destPath, { recursive: true });
    fs.readdirSync(srcPath).forEach((entry) => {
      copyRecursive(path.join(srcPath, entry), path.join(destPath, entry));
    });
    return;
  }

  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.copyFileSync(srcPath, destPath);
}

// Remplace chaque <div data-section="sections/x.html"></div> par le contenu du fichier.
// La page servie est ainsi complète sans JavaScript (SEO, aperçus de partage, rapidité).
function inlineSections(html) {
  return html.replace(
    /<div data-section="([^"]+)"><\/div>/g,
    (placeholder, sectionPath) => {
      const absolutePath = path.join(rootDir, sectionPath);
      if (!fs.existsSync(absolutePath)) {
        throw new Error(`Section introuvable: ${sectionPath}`);
      }
      return fs.readFileSync(absolutePath, "utf8").trim();
    }
  );
}

// Ajoute une empreinte du contenu aux CSS/JS locaux (ex. js/main.js?v=3f2a9c1b).
// Quand un fichier change, son URL change : les navigateurs ne peuvent plus
// servir une ancienne version gardée en cache.
function addCacheBusting(html) {
  return html.replace(
    /(<(?:link|script)\b[^>]*\b(?:href|src)=")((?:css|js)\/[^"?#]+\.(?:css|js))"/g,
    (match, prefix, assetPath) => {
      const content = fs.readFileSync(path.join(rootDir, assetPath));
      const hash = crypto.createHash("sha256").update(content).digest("hex").slice(0, 10);
      return `${prefix}${assetPath}?v=${hash}"`;
    }
  );
}

function build() {
  ensureCleanDist();

  itemsToCopy.forEach((item) => {
    const source = path.join(rootDir, item);
    if (!fs.existsSync(source)) {
      throw new Error(`Élément à copier introuvable: ${item}`);
    }
    copyRecursive(source, path.join(distDir, item));
  });

  const indexHtml = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  const builtHtml = addCacheBusting(inlineSections(indexHtml));
  if (builtHtml.includes("data-section=")) {
    throw new Error("Des sections n'ont pas pu être insérées dans index.html.");
  }
  fs.writeFileSync(path.join(distDir, "index.html"), builtHtml);

  console.log("✅ Build terminé: dossier dist/ prêt pour le déploiement (sections intégrées).");
}

try {
  build();
} catch (error) {
  console.error("❌ Build échoué.");
  console.error(error.message);
  process.exit(1);
}
