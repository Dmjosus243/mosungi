// Fait tourner le vrai réseau d'agents avec un modèle à réponses écrites d'avance.
// Aucun fournisseur d'IA n'est appelé.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { App } from "../script.js";
import { AssistantMount } from "../site.js";
import { registerActions } from "../site-actions.js";
import { registerActions as registerBridge } from "../bridge/bridge-actions.js";
import { readFares, COMMUNES } from "../../wewa-express/fares.js";
import { COMMUNES as SHOP_COMMUNES } from "../products.js";

const BASE = "http://localhost:8080", scope = {base: BASE, network: "mosungi"};
const json = async (f) => JSON.parse(await readFile(new URL(`../${f}`, import.meta.url), "utf8"));
const config = await json("mosungi.network.json"), manifest = await json("agent-manifest.json");

async function run(steps, {confirm = async () => true, consent = async () => "decline"} = {}) {
  const network = new AgentNetwork(config, "mosungi"), actions = new ActionRegistry(), calls = [];
  registerActions({register: actions.register.bind(actions, scope)});
  const llm = {chat: async ({messages, tools}) => {
    calls.push({messages: [...messages], tools: (tools || []).map((t) => t.function.name), size: messages[0].content.length + JSON.stringify(tools || []).length});
    let s = steps[calls.length - 1];
    if (typeof s === "function") s = s(messages);
    return s.text ? {content: s.text, toolCalls: []} : {content: "", toolCalls: [{id: `c${calls.length}`, type: "function", function: {name: s.tool, arguments: JSON.stringify(s.args || {})}}]};
  }};
  const answer = await runAgent({
    network, manifest, actions, llm, baseOrigin: BASE, displayOrigin: "localhost:8080", trace: new TraceBus(), isTop: true,
    frontMan: network.findFrontMan(), history: [], confirmWebsiteActions: confirm, requestConsent: consent,
  }, network.findFrontMan(), "test");
  return {answer, calls};
}
const empty = () => App.page.setQuantities(App.page.catalogIds().map((id) => ({id, quantity: 0})));

test("le réseau est valide et chaque agent n'a que ses outils", () => {
  assert.doesNotThrow(() => validateNetwork(new AgentNetwork(config, "mosungi")));
  const holders = config.tools.filter((a) => (a.tools || []).includes("website_place_demo_order")).map((a) => a.name);
  assert.deepEqual(holders, ["commande"]);
});

test("le conseiller calcule une liste sans toucher au panier", async () => {
  empty();
  const before = App.page.version;
  const {calls} = await run([
    {tool: "conseiller", args: {request: "pondu pour 6, 25 000 FC"}},
    {tool: "website_price_list", args: {items: [{id: "pondu", quantity: 3}, {id: "fufu", quantity: 2}], budget: 25000}},
    {text: "liste"}, {text: "ok"},
  ]);
  assert.match(calls[2].messages.at(-1).content, /12000/);
  assert.match(calls[2].messages.at(-1).content, /"withinBudget":true/);
  assert.equal(App.page.version, before);
  for (const c of calls) assert.ok(c.size < 16000, `${c.size} caractères`);
});

test("sans l'accord du visiteur, rien n'est commandé", async () => {
  empty();
  App.page.addItem("riz", 1);
  const order = () => ({tool: "website_place_demo_order", args: {customerName: "Grace", fulfillment: "pickup", expectedVersion: App.page.version}});
  const steps = [{tool: "commande", args: {request: "Grace, retrait"}}, order, {text: "x"}, {text: "x"}];
  await run(steps, {confirm: async () => false});
  assert.equal(App.page.orders, 0);
  await run(steps);
  assert.equal(App.page.orders, 1);
});

test("si le visiteur refuse, le livreur n'est pas contacté", async () => {
  let contacted = false;
  const {calls} = await run([{tool: "wewa_express", args: {request: "Gombe ?"}}, {text: "x"}], {consent: async (i) => { contacted = i.peerLabel; return "decline"; }});
  assert.equal(contacted, "Wewa Express");
  assert.match(calls[1].messages.at(-1).content, /declined/);
});

test("le nom et l'adresse ne partent pas avec l'état de la boutique", () => {
  empty();
  App.page.addItem("riz", 1);
  App.page.placeOrder({customerName: "Grace Secret", fulfillment: "delivery", commune: "Gombe", address: "av. Secret 3"});
  assert.doesNotMatch(JSON.stringify(App.page.getState()), /Secret/);
});

test("la fenêtre d'accord montre le total, ou la raison du refus", () => {
  empty();
  App.page.addItem("huile", 2);
  const item = (args) => ({action: "place_demo_order", origin: BASE, effect: "irreversible", arguments: args});
  assert.match(AssistantMount.dialogContent(item({customerName: "Grace", fulfillment: "pickup"})).details.Total, /11.000/);
  assert.ok(AssistantMount.dialogContent(item({customerName: "", fulfillment: "pickup"})).refusal);
});

test("les autres sites ne lisent que le catalogue", () => {
  const shared = [];
  registerBridge({register: (a) => shared.push(a)});
  assert.deepEqual(shared.map((a) => [a.name, a.effect]), [["get_shop_state", "read"]]);
  assert.equal("cart" in shared[0].execute(), false);
});

test("le livreur dessert les mêmes communes que la boutique", () => {
  assert.deepEqual([...COMMUNES].sort(), [...SHOP_COMMUNES].sort());
  assert.equal(readFares({commune: "Gombe"}).fares.length, 1);
});

test("le panier ne change qu'avec l'accord du visiteur, qui voit le site et le nouveau total", async () => {
  empty();
  const steps = [{tool: "website_add_to_cart", args: {id: "huile", quantity: 2}}, {text: "x"}], seen = [];
  const {calls} = await run(steps, {confirm: async (items) => { seen.push(items); return false; }});
  assert.equal(App.page.cartState().total, 0);
  assert.match(calls[1].messages.at(-1).content, /cancelled/);
  const {details} = AssistantMount.dialogContent(seen[0][0]);
  assert.equal(details.Site, "localhost:8080");
  assert.equal(details["Huile de palme"], "0 → 2");
  assert.match(details["Nouveau total du panier"], /11.000/);
  await run(steps);
  assert.equal(App.page.cartState().total, 11000);
  App.page.limit = 5000;
  assert.ok(AssistantMount.dialogContent({...seen[0][0], arguments: {id: "riz", quantity: 1}}).refusal);
  App.page.limit = null;
});
