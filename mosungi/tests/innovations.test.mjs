import test from "node:test";
import assert from "node:assert/strict";
import { ShopPage } from "../script.js";
import { PRODUCTS } from "../products.js";
import { RECIPES } from "../recipes.js";
import { Proof } from "../proof.js";
import { registerActions } from "../site-actions.js";
import { App } from "../script.js";

const pondu = {dish: "pondu", people: 6, budget: 25000};

test("chaque recette n'utilise que des produits du catalogue", () => {
  const ids = PRODUCTS.map((p) => p.id);
  for (const r of RECIPES) for (const i of r.items) { assert.ok(ids.includes(i.id)); if (i.swap) assert.ok(ids.includes(i.swap)); }
});
test("le prix de la livraison change la liste pour tenir dans le budget", () => {
  const s = new ShopPage();
  const pickup = s.planMeal(pondu), gombe = s.planMeal({...pondu, deliveryFee: 6000});
  assert.equal(pickup.total, 21000);
  assert.ok(pickup.lines.some((l) => l.id === "arachides"));
  assert.equal(gombe.totalWithDelivery, 23500);
  assert.equal(gombe.withinBudget, true);
  assert.ok(!gombe.lines.some((l) => l.id === "arachides"));
  assert.deepEqual(gombe.changes, ["Poisson fumé retiré."]);
  assert.equal(s.version, 0);
});
test("toutes les listes sont exactes, en stock, et disent si elles dépassent", () => {
  const s = new ShopPage();
  for (const r of RECIPES) for (let people = 1; people <= 30; people++) for (const budget of [0, 10000, 30000, 100000]) for (const deliveryFee of [0, 6000]) {
    const p = s.planMeal({dish: r.id, people, budget, deliveryFee});
    assert.equal(p.total, p.lines.reduce((n, l) => n + l.quantity * PRODUCTS.find((x) => x.id === l.id).price, 0));
    assert.equal(p.withinBudget, p.total + deliveryFee <= budget);
    assert.equal(p.left, budget - p.total - deliveryFee);
    for (const l of p.lines) assert.ok(l.quantity <= PRODUCTS.find((x) => x.id === l.id).stock);
    if (!p.ok) assert.ok(p.reason);
  }
});
test("l'assistant ne peut pas dépasser le plafond, le visiteur oui", () => {
  const s = new ShopPage();
  s.limit = 20000;
  assert.equal(s.byAgent(() => s.addItem("riz", 1)).ok, true);
  const refused = s.byAgent(() => s.addItem("riz", 1));
  assert.equal(refused.field, "limit");
  assert.equal(s.cartState().total, 18000);
  assert.equal(s.addItem("riz", 1).ok, true);
  const order = {customerName: "Grace", fulfillment: "pickup"};
  assert.equal(s.byAgent(() => s.placeOrder(order)).field, "limit");
  assert.equal(s.byAgent(() => s.setQuantities([{id: "riz", quantity: 1}])).ok, true);
  assert.equal(s.placeOrder(order).ok, true);
});
test("le plafond s'applique vraiment aux outils des agents", () => {
  const tools = new Map();
  registerActions({register: (a) => tools.set(a.name, a)});
  App.page.limit = 5000;
  assert.equal(tools.get("add_to_cart").execute({id: "riz", quantity: 1}).ok, false);
  App.page.limit = null;
  assert.equal(tools.get("add_to_cart").execute({id: "riz", quantity: 1}).ok, true);
});
test("un produit listé deux fois est refusé", () => {
  assert.equal(new ShopPage().setQuantities([{id: "riz", quantity: 1}, {id: "riz", quantity: 2}]).ok, false);
});
test("un montant inventé est signalé, un montant réel est attribué", () => {
  const p = new Proof();
  p.recordCall({}, {total: 21000, lines: [{unitPrice: 2000}]});
  p.recordText("La course coûte 6 000 FC.", "partner");
  p.recordVisitor("budget 25 000");
  assert.deepEqual(p.check("**21 000** FC, 2,000 FC, 6 000 FC, 25 000 FC, et 7 777 FC pour 6 personnes"), {shop: [21000, 2000], partner: [6000], visitor: [25000], unknown: [7777]});
});
test("un tarif inventé par le modèle ne devient pas une source", () => {
  const p = new Proof(), s = new ShopPage(), args = {...pondu, deliveryFee: 1234};
  p.recordCall(args, s.planMeal(args));
  assert.deepEqual(p.check("1 234 FC").unknown, [1234]);
  assert.equal(p.check(`${s.planMeal(args).totalWithDelivery} FC`).unknown.length, 1);
});
