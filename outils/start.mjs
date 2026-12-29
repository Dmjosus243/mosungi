// Lance les deux sites sur deux adresses différentes, comme en ligne.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
const serve = (folder, port, host) => spawn(process.execPath, [fileURLToPath(new URL("scripts/serve_site.mjs", import.meta.url)), folder, "--port", port, "--open-as", host], {stdio: "inherit"});
const both = [serve("mosungi", "8080", "127.0.0.1"), serve("wewa-express", "8081", "localhost")];
console.log("\nBoutique : http://127.0.0.1:8080/\nLivreur  : http://localhost:8081/\nCtrl+C pour arrêter.\n");
process.on("SIGINT", () => { both.forEach((p) => p.kill()); process.exit(); });
