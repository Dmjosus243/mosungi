// Le serveur d'IA, avec un faux fournisseur.
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../../serveur-ia/worker.js";

const SHOP = "https://shop.example", yes = {limit: async () => ({success: true})}, no = {limit: async () => ({success: false})};
const env = {ALLOWED_ORIGINS: `${SHOP}, https://rider.example`, LLM_URL: "https://ai.example/v1", LLM_MODEL: "bon-modele", LLM_KEY: "SECRET", PER_VISITOR: yes, ALL_VISITORS: yes};
const ask = (o = {}) => new Request(`https://ia.example${o.path || "/v1/chat/completions"}`, {method: o.method || "POST", headers: {Origin: o.origin || SHOP, Authorization: "Bearer CLE-DU-VISITEUR"}, body: o.method === "OPTIONS" ? undefined : o.body || JSON.stringify({model: "modele-cher", stream: true, n: 50, messages: [{role: "user", content: "Mbote"}]})});

async function run(request, settings = env, reply = () => new Response("data: ok\n\n", {headers: {"Content-Type": "text/event-stream"}})) {
  const real = globalThis.fetch, log = console.error, sent = [];
  globalThis.fetch = async (url, init) => { sent.push({url, headers: init.headers, body: JSON.parse(init.body)}); return reply(); };
  console.error = () => {};
  try { const r = await worker.fetch(request, settings); return {status: r.status, headers: r.headers, text: await r.text(), sent}; } finally { globalThis.fetch = real; console.error = log; }
}

test("il ajoute sa clé et impose son modèle, sans relayer celle du visiteur", async () => {
  const {status, headers, text, sent} = await run(ask());
  assert.equal(status, 200);
  assert.equal(text, "data: ok\n\n");
  assert.equal(headers.get("Access-Control-Allow-Origin"), SHOP);
  assert.equal(sent[0].headers.Authorization, "Bearer SECRET");
  assert.equal(sent[0].body.model, "bon-modele");
  assert.equal(sent[0].body.n, undefined);
  assert.ok(sent[0].body.max_tokens > 0);
});
test("il refuse les autres sites, les gros envois et l'excès de messages", async () => {
  const cases = [[ask({origin: "https://autre.example"}), env, 403], [ask({body: "x".repeat(300001)}), env, 413], [ask({body: "{"}), env, 400], [ask(), {...env, PER_VISITOR: no}, 429], [ask(), {...env, ALL_VISITORS: no}, 429], [ask(), {...env, PER_VISITOR: undefined}, 503], [ask({path: "/autre"}), env, 404]];
  for (const [request, settings, expected] of cases) {
    const r = await run(request, settings);
    assert.equal(r.status, expected);
    assert.equal(r.sent.length, 0);
  }
});
test("une erreur du fournisseur ne montre ni détail ni clé", async () => {
  const r = await run(ask(), env, () => new Response("Insufficient funds for SECRET", {status: 402}));
  assert.equal(r.status, 429);
  assert.doesNotMatch(r.text, /SECRET|funds/);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), SHOP);
});
test("il répond à la demande préalable du navigateur", async () => {
  const r = await run(ask({method: "OPTIONS"}));
  assert.equal(r.status, 204);
  assert.match(r.headers.get("Access-Control-Allow-Headers"), /Content-Type/);
});
