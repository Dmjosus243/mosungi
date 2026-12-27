// Ce que la boutique partage avec les autres sites agentiques : le catalogue, rien d'autre.
// Le panier et les commandes d'un visiteur ne sortent jamais de sa page.
import { PRODUCTS, SHOP } from "../products.js";

export function registerActions(actions) {
  actions.register({
    name: "get_shop_state",
    description: "Read the products (ids, French, English and Lingala names, sizes, prices) and the opening hours. Call it before answering about any of these. Baskets and orders are on the shop's own page.",
    effect: "read",
    availability: "bridge",
    // Tout ceci est déjà public sur la page, donc ouvert à tous les sites.
    callerOrigins: ["*"],
    inputSchema: {type: "object", properties: {}, additionalProperties: false},
    execute: () => ({
      shop: {name: SHOP.name, commune: SHOP.commune, hours: SHOP.hours, page: new URL("../", import.meta.url).href},
      products: PRODUCTS.map((p) => ({id: p.id, french: p.fr, english: p.en, lingala: p.ln, size: p.size, price: p.price, currency: SHOP.currency})),
      demo: true,
    }),
  });
}
