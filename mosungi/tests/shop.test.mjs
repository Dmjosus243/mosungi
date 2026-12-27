import test from "node:test";
import assert from "node:assert/strict";
import { ShopPage } from "../script.js";
import { ART } from "../art.js";
import { PRODUCTS } from "../products.js";

const buyer = {customerName: "Grace", fulfillment: "pickup"};

test("chaque produit a un dessin et un identifiant unique", () => {
  for (const p of PRODUCTS) assert.ok(ART[p.art], p.id);
  assert.equal(new Set(PRODUCTS.map((p) => p.id)).size, PRODUCTS.length);
});
test("le total suit les quantités", () => {
  const s = new ShopPage();
  s.addItem("riz", 2);
  assert.equal(s.addItem("huile", 1).cart.total, 41500);
  assert.equal(s.setQuantities([{id: "riz", quantity: 0}]).cart.total, 5500);
});
test("un refus ne change rien", () => {
  const s = new ShopPage();
  s.addItem("poisson", 4);
  const before = s.cartState();
  for (const r of [s.addItem("poisson"), s.addItem("sucre"), s.addItem("rien"), s.addItem("riz", 1.5), s.setQuantities([{id: "riz", quantity: 1}, {id: "sucre", quantity: 1}])]) assert.equal(r.ok, false);
  assert.deepEqual(s.cartState(), before);
});
test("la commande est vérifiée, puis vide le panier et baisse le stock", () => {
  const s = new ShopPage();
  assert.equal(s.placeOrder(buyer).field, "cart");
  s.addItem("riz", 2);
  assert.equal(s.placeOrder({...buyer, customerName: " "}).field, "customerName");
  assert.equal(s.placeOrder({...buyer, fulfillment: "delivery"}).field, "commune");
  assert.equal(s.placeOrder({...buyer, fulfillment: "delivery", commune: "Gombe"}).field, "address");
  assert.equal(s.placeOrder({...buyer, expectedVersion: 0}).field, "expectedVersion");
  const {order} = s.placeOrder({...buyer, expectedVersion: s.version});
  assert.equal(order.number, "MS-001");
  assert.equal(order.total, 36000);
  assert.equal(s.cartState().total, 0);
  assert.equal(s.getState().products[0].inStock, 12);
});
