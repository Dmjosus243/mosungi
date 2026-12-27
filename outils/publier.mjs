// Prépare les deux sites pour la mise en ligne, dans dist/. Les sources ne changent pas.
// Usage : npm run online -- https://ma-boutique.example https://mon-livreur.example
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), LOCAL = "http://localhost:8081";
const stop = (why) => { console.error(`${why}\nUsage : npm run online -- https://<boutique> https://<livreur>`); process.exit(1); };
const [shop, rider] = process.argv.slice(2).map((a) => { try { return new URL(a); } catch { return stop(`Adresse invalide : ${a}`); } });
if (!shop || !rider) stop("Il faut deux adresses.");
if (shop.protocol !== "https:" || rider.protocol !== "https:") stop("Les deux adresses doivent être en https.");
if (shop.origin === rider.origin) stop("Les deux sites doivent être sur deux domaines différents : c'est ce que le projet démontre.");
const riderBase = rider.origin + rider.pathname.replace(/\/$/, "");

const dist = path.join(root, "dist");
if (existsSync(dist)) rmSync(dist, {recursive: true});
for (const [site, network] of [["mosungi", "mosungi"], ["wewa-express", "wewa_express"]]) {
  const to = path.join(dist, site);
  cpSync(path.join(root, site), to, {recursive: true, filter: (f) => path.basename(f) !== "tests"});
  // Les en-têtes que le concours demande, pour Netlify et Cloudflare Pages.
  const open = ["/agent-manifest.json", `/${network}.network.json`, "/links.json", "/agent-mcp.json", "/.well-known/nsdeploy.json", "/.well-known/nsdeploy-agent.json"];
  writeFileSync(path.join(to, "_headers"), `${open.map((f) => `${f}\n  Access-Control-Allow-Origin: *`).join("\n")}\n/runtime/sandbox-worker.js\n  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'\n`);
}
const change = (file, edit) => { const f = path.join(dist, "mosungi", file); writeFileSync(f, edit(readFileSync(f, "utf8"))); };
for (const f of ["mosungi.hocon", "products.js"]) change(f, (s) => s.replaceAll(LOCAL, riderBase));
change("agent-manifest.json", (s) => s.replaceAll(LOCAL, rider.origin)); // une origine, sans chemin
for (const [site, network] of [["mosungi", "mosungi"], ["wewa-express", "wewa_express"]]) {
  const built = spawnSync(process.execPath, [path.join(root, "outils/scripts/build_network.mjs"), path.join(dist, site, `${network}.hocon`), "--manifest", path.join(dist, site, "agent-manifest.json")], {encoding: "utf8"});
  if (built.status !== 0) { console.error(built.stdout, built.stderr); process.exit(1); }
}
console.log(`Prêt :\n  dist/mosungi       -> ${shop.href}\n  dist/wewa-express  -> ${rider.href}\nEnvoyez chaque dossier à son adresse, puis lancez le contrôle officiel check_site.mjs sur les deux.`);
