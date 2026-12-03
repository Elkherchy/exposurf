#!/usr/bin/env node
/**
 * GreenSkill — repère dans un projet TypeScript / Next.js / MongoDB les structures de code qui font
 * consommer trop de ressources (requêtes en boucle, appels réseau répétés, données chargées en trop,
 * calculs quadratiques, sondages trop fréquents, polices et images en trop).
 * Usage : node scan.mjs [dossier=src] [--json]
 * Sans dépendance. Sortie : une ligne par constat, triée par gravité, avec la correction proposée.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "src";
const asJson = process.argv.includes("--json");
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(ts|tsx|js|mjs)$/.test(name) && !/\.test\./.test(name)) files.push(full);
  }
})(root);

const DB_CALL = /\.(find|findOne|countDocuments|aggregate|updateOne|updateMany|insertOne|replaceOne|deleteOne|deleteMany)\(/;
const RULES = [
  {
    id: "requete-en-boucle",
    severity: 3,
    title: "Requête base de données dans une boucle (N+1)",
    fix: "Une seule requête : `$in` sur les identifiants, `bulkWrite` pour les écritures, ou `aggregate` avec `$group`.",
    test: (line, ctx) => ctx.inLoop && /\bawait\b/.test(line) && DB_CALL.test(line),
  },
  {
    id: "fetch-en-boucle",
    severity: 3,
    title: "Appel réseau dans une boucle",
    fix: "Regrouper les appels (une requête pour plusieurs points), les paralléliser avec `Promise.all` et les mettre en cache.",
    test: (line, ctx) => ctx.inLoop && /\bawait\s+fetch\(/.test(line),
  },
  {
    id: "lecture-sans-limite",
    severity: 2,
    title: "Collection lue en entier, sans projection ni limite",
    fix: "Ajouter `.project({...})` pour ne lire que les champs utiles et `.limit(n)`, ou agréger côté base.",
    test: (line, ctx) => /\.find\(\s*(\{\s*\})?\s*\)\s*\.toArray\(\)/.test(line) && !/limit|project/.test(ctx.window),
  },
  {
    id: "recherche-quadratique",
    severity: 2,
    title: "Recherche linéaire dans une boucle (coût quadratique)",
    fix: "Construire une fois une `Map` ou un `Set` indexé par identifiant, puis lire en O(1).",
    test: (line, ctx) => ctx.inLoop && /\.(find|filter|some|includes|indexOf)\(\s*\(?\s*\w+\s*\)?\s*=>/.test(line) && /\.(map|forEach|filter|reduce)\(|for\s*\(/.test(ctx.loopHead),
  },
  {
    id: "copie-profonde",
    severity: 1,
    title: "Copie profonde par JSON.parse(JSON.stringify())",
    fix: "Utiliser `structuredClone`, ou mieux, éviter la copie.",
    test: (line) => /JSON\.parse\(\s*JSON\.stringify\(/.test(line),
  },
  {
    id: "sondage-frequent",
    severity: 2,
    title: "Sondage trop fréquent (setInterval de moins de 30 s)",
    fix: "Allonger l'intervalle, suspendre quand l'onglet est caché (`visibilitychange`), ou pousser les changements.",
    // Une minuterie déjà suspendue quand l'onglet est caché n'est plus signalée.
    test: (line, ctx) => {
      const m = line.match(/setInterval\([^,]+,\s*([\d_]+)\s*\)/);
      return Boolean(m && Number(m[1].replace(/_/g, "")) < 30_000) && !/document\.hidden|visibilitychange/.test(ctx.file);
    },
  },
  {
    id: "img-sans-optimisation",
    severity: 1,
    title: "Balise <img> servie sans redimensionnement",
    fix: "Utiliser `next/image` (taille adaptée à l'écran, format moderne, chargement différé) ou fournir `srcset` + `loading=\"lazy\"`.",
    test: (line) => /<img\s/.test(line),
  },
  {
    id: "fetch-sans-cache",
    severity: 2,
    title: "Appel à une API externe sans cache",
    fix: "Mettre le résultat en cache (`\"use cache\"` + `cacheLife`, ou `next: { revalidate }`) : la même donnée sert à tous les visiteurs.",
    test: (line, ctx) => /fetch\(\s*[`"']https?:\/\//.test(line) && !/use cache|revalidate|cache:/.test(ctx.file),
  },
];

const findings = [];
for (const file of files) {
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  // Profondeur de boucle approximative : on suit les accolades ouvertes par for / while / .map / .forEach.
  const loopStack = [];
  let depth = 0;
  lines.forEach((line, i) => {
    const opens = (line.match(/\{/g) || []).length;
    const closes = (line.match(/\}/g) || []).length;
    const startsLoop = /\bfor\s*\(|\bwhile\s*\(|\.(map|forEach|flatMap|reduce)\(\s*(async\s*)?\(?[\w\s,{}]*\)?\s*=>/.test(line);
    const ctx = {
      inLoop: loopStack.length > 0 || (startsLoop && /=>\s*[^{]*$/.test(line)),
      loopHead: loopStack.length ? loopStack[loopStack.length - 1].head : startsLoop ? line : "",
      window: lines.slice(Math.max(0, i - 1), i + 3).join(" "),
      file: text,
    };
    for (const rule of RULES) {
      if (rule.test(line, ctx)) findings.push({ rule: rule.id, severity: rule.severity, title: rule.title, fix: rule.fix, file: relative(process.cwd(), file), line: i + 1, code: line.trim().slice(0, 140) });
    }
    if (startsLoop && opens > closes) loopStack.push({ depth, head: line });
    depth += opens - closes;
    while (loopStack.length && depth <= loopStack[loopStack.length - 1].depth) loopStack.pop();
  });
}

// Polices (règle par fichier) : chaque famille préchargée pèse sur toutes les pages du site.
for (const file of files) {
  const text = readFileSync(file, "utf8");
  if (!/from\s+["']next\/font\/google["']/.test(text)) continue;
  const calls = [...text.matchAll(/const\s+(\w+)\s*=\s*([A-Z][A-Za-z_]+)\(\s*\{([\s\S]*?)\}\s*\)/g)];
  const preloaded = calls.filter((c) => !/preload:\s*false/.test(c[3]));
  for (const c of calls) {
    const line = text.slice(0, c.index).split("\n").length;
    const opts = c[3];
    if (/latin-ext/.test(opts) && !/preload:\s*false/.test(opts))
      findings.push({ rule: "police-sous-ensemble", severity: 2, title: `Police ${c[2]} : sous-ensemble latin-ext préchargé`, fix: "Le français tient dans le sous-ensemble « latin » (é, è, ç, œ compris) : retirer latin-ext du préchargement.", file: relative(process.cwd(), file), line, code: `${c[2]}({${opts.replace(/\s+/g, " ").trim()}})`.slice(0, 140) });
  }
  if (preloaded.length > 2)
    findings.push({ rule: "polices-multiples", severity: 2, title: `${preloaded.length} familles de police préchargées sur chaque page`, fix: "Précharger une famille (et une mono si besoin) ; passer les autres en `preload: false` ou les charger seulement là où elles servent.", file: relative(process.cwd(), file), line: text.slice(0, preloaded[0].index).split("\n").length, code: preloaded.map((c) => c[2]).join(", ") });
}

// Images (règle par fichier) : un fichier de public/ est téléchargé tel quel, sans redimensionnement.
const IMAGE_LIMIT_KO = 200;
const publicDir = join(root, "..", "public");
if (existsSync(publicDir))
  (function walkPublic(dir) {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const stat = statSync(full);
      if (stat.isDirectory()) walkPublic(full);
      else if (/\.(png|jpe?g|webp|avif|gif)$/i.test(name) && stat.size > IMAGE_LIMIT_KO * 1024)
        findings.push({ rule: "image-lourde", severity: 2, title: `Image de ${Math.round(stat.size / 1024)} Ko servie telle quelle`, fix: `Réduire à la taille d'affichage réelle et recompresser (ex. \`cwebp -q 62 -resize 1280 0\`), viser moins de ${IMAGE_LIMIT_KO} Ko ; comparer les captures avant / après.`, file: relative(process.cwd(), full), line: 1, code: name });
    }
  })(publicDir);

findings.sort((a, b) => b.severity - a.severity || a.file.localeCompare(b.file) || a.line - b.line);
if (asJson) {
  console.log(JSON.stringify({ scanned: files.length, findings }, null, 2));
} else {
  const label = { 3: "FORT", 2: "MOYEN", 1: "FAIBLE" };
  console.log(`GreenSkill : ${files.length} fichiers analysés, ${findings.length} constat(s).\n`);
  for (const f of findings) console.log(`[${label[f.severity]}] ${f.file}:${f.line}  ${f.title}\n    ${f.code}\n    → ${f.fix}\n`);
}
