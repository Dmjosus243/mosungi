// Prépare les deux sites pour la mise en ligne, dans dist/. Les sources ne changent pas.
// Usage : npm run online -- https://ma-boutique.example https://mon-livreur.example [https://mon-ia.example/v1]
// La troisième adresse est celle de serveur-ia/ : avec elle, les visiteurs discutent sans clé.
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), LOCAL = "http://localhost:8081";
const stop = (why) => { console.error(`${why}\nUsage : npm run online -- https://<boutique> https://<livreur> [https://<serveur-ia>/v1]`); process.exit(1); };
const [shop, rider, ai] = process.argv.slice(2).map((a) => { try { return new URL(a); } catch { return stop(`Adresse invalide : ${a}`); } });
if (!shop || !rider) stop("Il faut deux adresses.");
if (shop.protocol !== "https:" || rider.protocol !== "https:") stop("Les deux adresses doivent être en https.");
if (shop.origin === rider.origin) stop("Les deux sites doivent être sur deux domaines différents : c'est ce que le projet démontre.");
if (ai && (ai.protocol !== "https:" || !/\/v1\/?$/.test(ai.pathname))) stop("L'adresse du serveur d'IA doit être en https et finir par /v1.");
const riderBase = rider.origin + rider.pathname.replace(/\/$/, "");

const dist = path.join(root, "dist");
if (existsSync(dist)) rmSync(dist, {recursive: true});
for (const [site, network] of [["mosungi", "mosungi"], ["wewa-express", "wewa_express"]]) {
  const to = path.join(dist, site);
  cpSync(path.join(root, site), to, {recursive: true, filter: (f) => path.basename(f) !== "tests"});
  // Les en-têtes que le concours demande, pour Netlify et Cloudflare Pages.
  const open = ["/agent-manifest.json", `/${network}.network.json`, "/links.json", "/agent-mcp.json", "/.well-known/nsdeploy.json", "/.well-known/nsdeploy-agent.json"];
  // La page n'exécute que ses propres scripts. Le visiteur peut choisir son fournisseur d'IA : connect-src reste ouvert en https.
  const csp = `default-src 'none'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https:; frame-src ${site === "mosungi" ? rider.origin : "'none'"}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
  const page = `  Content-Security-Policy: ${csp}\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin`;
  writeFileSync(path.join(to, "_headers"), `/\n${page}\n/index.html\n${page}\n${open.map((f) => `${f}\n  Access-Control-Allow-Origin: *`).join("\n")}\n/runtime/sandbox-worker.js\n  Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'\n`);
}
const change = (file, edit) => { const f = path.join(dist, "mosungi", file); writeFileSync(f, edit(readFileSync(f, "utf8"))); };
for (const f of ["mosungi.hocon", "products.js"]) change(f, (s) => s.replaceAll(LOCAL, riderBase));
change("agent-manifest.json", (s) => s.replaceAll(LOCAL, rider.origin)); // une origine, sans chemin
if (ai) {
  for (const site of ["mosungi", "wewa-express"]) {
    const f = path.join(dist, site, "agent-manifest.json"), m = JSON.parse(readFileSync(f, "utf8"));
    m.llm_router = {...m.llm_router, base_url: ai.href.replace(/\/$/, ""), publisher_funded: true, mock: false};
    writeFileSync(f, `${JSON.stringify(m, null, 2)}\n`);
  }
}
for (const [site, network] of [["mosungi", "mosungi"], ["wewa-express", "wewa_express"]]) {
  const built = spawnSync(process.execPath, [path.join(root, "outils/scripts/build_network.mjs"), path.join(dist, site, `${network}.hocon`), "--manifest", path.join(dist, site, "agent-manifest.json")], {encoding: "utf8"});
  if (built.status !== 0) { console.error(built.stdout, built.stderr); process.exit(1); }
}
console.log(`Prêt :\n  dist/mosungi       -> ${shop.href}\n  dist/wewa-express  -> ${rider.href}\nEnvoyez chaque dossier à son adresse, puis vérifiez leur liaison :\n  node outils/scripts/check_partner.mjs ${riderBase}/wewa_express --origin ${shop.origin}\n${ai ? "L'IA est payée par le site : aucune clé n'est demandée." : "Sans serveur d'IA, chaque visiteur doit connecter sa propre clé."}`);
