// La boutique : le panier, les règles et l'affichage.
// App.page contient les opérations. Les boutons de la page les appellent, et les
// agents IA appelleront exactement les mêmes : une seule version des règles.
import { PRODUCTS, SHOP, COMMUNES } from "./products.js";
import { ART } from "./art.js";

const TEXT = {
  fr: {
    tagline: "L'alimentation du quartier, commandée en deux minutes.", open: "Ouvert de 8 h à 20 h, 7 jours sur 7", place: "Lemba, Kinshasa",
    search: "Chercher un produit", all: "Tout", base: "Riz et farines", frais: "Frais", epicerie: "Épicerie",
    add: "Ajouter", out: "Épuisé", left: (n) => `Plus que ${n}`, none: "Aucun produit trouvé. Essayez un autre mot.",
    cart: "Votre panier", empty: "Votre panier est vide. Ajoutez un produit pour commencer.", total: "Total", clear: "Vider le panier",
    name: "Votre nom", how: "Comment recevoir la commande ?", pickup: "Je passe la prendre", delivery: "Livraison",
    commune: "Commune", choose: "Choisir…", address: "Avenue, numéro et repère", addressHint: "Exemple : av. Kikwit 12, près de l'église",
    fee: "La livraison se paie à part, au livreur Wewa Express.", partner: "Voir ses tarifs",
    ask: "Dites ce qu'il vous faut", askSub: "Un plat, un budget, un nombre de personnes : l'assistant cherche, remplit le panier et prépare la commande avec vous.",
    askNote: "Vos messages, le catalogue et le panier sont envoyés au fournisseur d'IA choisi dans les réglages. Rien n'est commandé sans votre accord.", order: "Passer la commande", demo: "Boutique de démonstration : aucun paiement, aucune livraison réelle. Ce que vous écrivez dans le formulaire reste dans cette page.",
    done: "Commande enregistrée", thanks: (o) => `Merci ${o.name}. Numéro ${o.number}, à payer à la réception.`, again: "Nouvelle commande", see: "Voir le panier",
    less: "Retirer un", more: "Ajouter un", items: (n) => `${n} article${n > 1 ? "s" : ""}`, note: "Prix et stocks d'exemple.",
    eUnknown: "Ce produit n'existe pas.", eQty: "La quantité doit être un nombre entier.", eStock: (p, n) => n ? `Il ne reste que ${n} × ${p}.` : `${p} est épuisé.`,
    eEmpty: "Le panier est vide.", eTwice: "Un produit est listé deux fois.", eName: "Indiquez votre nom.", eHow: "Choisissez le retrait ou la livraison.", eCommune: "Choisissez votre commune.", eAddress: "Indiquez une adresse ou un repère.", eStale: "Le panier a changé. Vérifiez-le avant de commander.",
  },
  en: {
    tagline: "Your neighbourhood groceries, ordered in two minutes.", open: "Open 8 am to 8 pm, 7 days a week", place: "Lemba, Kinshasa",
    search: "Search for a product", all: "All", base: "Rice and flour", frais: "Fresh", epicerie: "Pantry",
    add: "Add", out: "Sold out", left: (n) => `Only ${n} left`, none: "No product found. Try another word.",
    cart: "Your basket", empty: "Your basket is empty. Add a product to start.", total: "Total", clear: "Empty the basket",
    name: "Your name", how: "How will you get your order?", pickup: "I'll pick it up", delivery: "Delivery",
    commune: "Commune (district)", choose: "Choose…", address: "Street, number and landmark", addressHint: "Example: 12 Kikwit Ave, near the church",
    fee: "Delivery is paid separately, to Wewa Express.", partner: "See their fares",
    ask: "Say what you need", askSub: "A dish, a budget, a number of people: the assistant looks it up, fills the basket and prepares the order with you.",
    askNote: "Your messages, the catalogue and the basket go to the AI provider chosen in the settings. Nothing is ordered without your approval.", order: "Place the order", demo: "Demo shop: no payment and no real delivery. What you type in the form stays in this page.",
    done: "Order recorded", thanks: (o) => `Thank you ${o.name}. Number ${o.number}, pay on receipt.`, again: "New order", see: "View basket",
    less: "Remove one", more: "Add one", items: (n) => `${n} item${n > 1 ? "s" : ""}`, note: "Sample prices and stock.",
    eUnknown: "This product does not exist.", eQty: "The quantity must be a whole number.", eStock: (p, n) => n ? `Only ${n} × ${p} left.` : `${p} is sold out.`,
    eEmpty: "The basket is empty.", eTwice: "A product is listed twice.", eName: "Enter your name.", eHow: "Choose pickup or delivery.", eCommune: "Choose your commune.", eAddress: "Enter an address or landmark.", eStale: "The basket has changed. Check it before ordering.",
  },
};

// Des exemples à toucher, au-dessus de la conversation.
const ASKS = {
  fr: ["Du pondu et du fufu pour 6, avec 25 000 FC", "Combien coûte la livraison à Gombe ?", "Mets 2 huiles de palme dans mon panier"],
  en: ["Pondu and fufu for 6 people, with 25,000 FC", "How much is delivery to Gombe?", "Put 2 palm oils in my basket"],
};

export const money = (n) => `${String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0")}\u00a0${SHOP.currency}`;
const find = (id) => PRODUCTS.find((p) => p.id === id);

/** Les opérations de la boutique. Un refus renvoie {ok:false, reason} et ne change rien. */
export class ShopPage {
  constructor() {
    this.lang = "fr";
    this.cart = new Map();
    this.sold = new Map();
    this.version = 0;
    this.orders = 0;
    this.lastOrder = null;
    this.onChange = () => {};
  }

  get t() { return TEXT[this.lang]; }
  label(p) { return p[this.lang]; }
  stock(p) { return p.stock - (this.sold.get(p.id) || 0); }
  refuse(reason, field) { return {ok: false, reason, field}; }
  catalogIds() { return PRODUCTS.map((p) => p.id); }

  lines() {
    return [...this.cart].map(([id, quantity]) => {
      const p = find(id);
      return {id, name: this.label(p), size: p.size, quantity, unitPrice: p.price, lineTotal: p.price * quantity};
    });
  }

  cartState() {
    const items = this.lines();
    return {version: this.version, items, total: items.reduce((s, l) => s + l.lineTotal, 0), currency: SHOP.currency};
  }

  getState() {
    return {
      shop: structuredClone(SHOP),
      now: new Date().toString(),
      products: PRODUCTS.map((p) => ({id: p.id, french: p.fr, english: p.en, lingala: p.ln, size: p.size, price: p.price, inStock: this.stock(p), category: p.cat})),
      cart: this.cartState(),
      deliveryCommunes: [...COMMUNES],
      delivery: {partner: SHOP.partner.name, link: SHOP.partner.url, note: "Delivery is a separate service. Its fee is paid to the partner and is not in the basket total."},
      lastOrder: this.publicOrder(),
      demo: true,
    };
  }

  /** La dernière commande sans le nom ni l'adresse : l'assistant n'en a pas besoin. */
  publicOrder() {
    if (!this.lastOrder) return null;
    const {name, address, ...rest} = structuredClone(this.lastOrder);
    return rest;
  }

  /** Calcule une liste d'achats sans toucher au panier. */
  priceList(items, budget) {
    const seen = new Set(), lines = [], problems = [];
    for (const {id, quantity} of items) {
      const p = find(id);
      if (!p) return this.refuse(this.t.eUnknown, "id");
      if (seen.has(id)) return this.refuse(this.t.eTwice, "items");
      seen.add(id);
      if (!Number.isInteger(quantity) || quantity < 1) return this.refuse(this.t.eQty, "quantity");
      if (quantity > this.stock(p)) problems.push(this.t.eStock(this.label(p), this.stock(p)));
      lines.push({id, name: this.label(p), size: p.size, quantity, unitPrice: p.price, lineTotal: p.price * quantity});
    }
    const total = lines.reduce((s, l) => s + l.lineTotal, 0);
    return {ok: !problems.length, reason: problems.join(" ") || undefined, lines, total, currency: SHOP.currency, ...(budget === undefined ? {} : {budget, withinBudget: total <= budget, left: budget - total})};
  }

  setQuantities(items) {
    const next = new Map(this.cart);
    for (const {id, quantity} of items) {
      const p = find(id);
      if (!p) return this.refuse(this.t.eUnknown, "id");
      if (!Number.isInteger(quantity) || quantity < 0) return this.refuse(this.t.eQty, "quantity");
      if (quantity > this.stock(p)) return this.refuse(this.t.eStock(this.label(p), this.stock(p)), "quantity");
      if (quantity) next.set(id, quantity); else next.delete(id);
    }
    this.cart = next;
    this.version += 1;
    this.onChange();
    return {ok: true, cart: this.cartState()};
  }

  addItem(id, quantity = 1) {
    if (!Number.isInteger(quantity) || quantity < 1) return this.refuse(this.t.eQty, "quantity");
    return this.setQuantities([{id, quantity: (this.cart.get(id) || 0) + quantity}]);
  }

  /** Vérifie une commande sans rien changer. */
  checkOrder({customerName = "", fulfillment, commune = "", address = "", expectedVersion} = {}) {
    const name = customerName.trim(), where = address.trim();
    if (!this.cart.size) return this.refuse(this.t.eEmpty, "cart");
    if (expectedVersion !== undefined && expectedVersion !== this.version) return this.refuse(this.t.eStale, "expectedVersion");
    if (!name) return this.refuse(this.t.eName, "customerName");
    if (!["pickup", "delivery"].includes(fulfillment)) return this.refuse(this.t.eHow, "fulfillment");
    if (fulfillment === "delivery" && !COMMUNES.includes(commune)) return this.refuse(this.t.eCommune, "commune");
    if (fulfillment === "delivery" && !where) return this.refuse(this.t.eAddress, "address");
    const {items, total, currency} = this.cartState();
    return {ok: true, name, fulfillment, commune: fulfillment === "delivery" ? commune : null, address: fulfillment === "delivery" ? where : null, items, total, currency};
  }

  placeOrder(args) {
    const check = this.checkOrder(args);
    if (!check.ok) return check;
    this.orders += 1;
    const {ok, ...order} = check;
    this.lastOrder = {number: `MS-${String(this.orders).padStart(3, "0")}`, ...order, demo: true};
    for (const l of order.items) this.sold.set(l.id, (this.sold.get(l.id) || 0) + l.quantity);
    this.cart = new Map();
    this.version += 1;
    this.onChange();
    return {ok: true, order: structuredClone(this.lastOrder)};
  }
}

/** L'affichage. Il ne contient aucune règle : tout passe par App.page. */
class View {
  constructor(page) {
    this.page = page;
    this.cat = "all";
    this.query = "";
    this.receipt = false;
    this.$ = (id) => document.getElementById(id);
    this.restore();
    this.known = page.orders;
    page.onChange = () => {
      // Une commande peut venir du formulaire ou de l'assistant : le reçu s'affiche toujours.
      if (page.orders > this.known) { this.known = page.orders; this.receipt = true; }
      this.save();
      this.draw();
    };
    this.bind();
    this.translate();
  }

  save() {
    try { localStorage.setItem("mosungi", JSON.stringify({lang: this.page.lang, cart: [...this.page.cart]})); } catch { /* sans mémoire, la page marche quand même */ }
  }

  restore() {
    try {
      const old = JSON.parse(localStorage.getItem("mosungi")) || {};
      if (TEXT[old.lang]) this.page.lang = old.lang;
      for (const [id, quantity] of old.cart || []) this.page.setQuantities([{id, quantity}]);
    } catch { /* rien à reprendre */ }
  }

  bind() {
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-do]");
      if (!b) return;
      const {do: what, id} = b.dataset;
      if (what === "add") { this.receipt = false; this.say(this.page.addItem(id)); }
      if (what === "less") this.page.setQuantities([{id, quantity: this.page.cart.get(id) - 1}]);
      if (what === "clear") this.page.setQuantities([...this.page.cart.keys()].map((k) => ({id: k, quantity: 0})));
      if (what === "again") { this.receipt = false; this.draw(); }
      if (what === "ask") { this.$("ns-input").value = b.textContent; this.$("ns-input").focus(); this.$("ns-send").click(); }
      if (what === "cat") { this.cat = id; this.draw(); }
      if (what === "lang") { this.page.lang = id; this.save(); this.translate(); }
    });
    this.$("search").addEventListener("input", (e) => { this.query = e.target.value; this.drawShelf(); });
    this.$("form").addEventListener("change", () => this.drawDelivery());
    this.$("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const done = this.page.placeOrder({customerName: f.get("customerName"), fulfillment: f.get("fulfillment"), commune: f.get("commune"), address: f.get("address"), expectedVersion: this.page.version});
      if (done.ok) { e.target.reset(); this.drawDelivery(); this.say(done); this.$("receipt").focus(); return; }
      this.say(done);
      e.target.querySelector(`[name="${done.field}"]`)?.focus();
    });
  }

  say(result) { this.$("message").textContent = result.ok ? "" : result.reason; }

  translate() {
    const t = this.page.t;
    document.documentElement.lang = this.page.lang;
    for (const el of document.querySelectorAll("[data-t]")) el.textContent = t[el.dataset.t];
    this.$("search").placeholder = t.search;
    this.$("search").setAttribute("aria-label", t.search);
    for (const b of document.querySelectorAll('[data-do="lang"]')) b.setAttribute("aria-pressed", b.dataset.id === this.page.lang);
    const chosen = this.$("commune").value;
    this.$("commune").replaceChildren(new Option(t.choose, ""), ...COMMUNES.map((c) => new Option(c, c)));
    this.$("commune").value = chosen;
    this.$("message").textContent = "";
    this.$("partner").href = SHOP.partner.url;
    this.$("asks").innerHTML = ASKS[this.page.lang].map((q) => `<button data-do="ask">${q}</button>`).join("");
    this.draw();
    this.drawDelivery();
  }

  draw() {
    // Redessiner remplace les boutons : on rend le focus au même bouton ensuite.
    const {do: what, id} = document.activeElement?.dataset || {};
    this.drawShelf();
    this.drawCart();
    if (what) (document.querySelector(`[data-do="${what}"][data-id="${id}"]`) || document.querySelector(`[data-do="add"][data-id="${id}"]`))?.focus({preventScroll: true});
  }

  drawShelf() {
    const {page} = this, t = page.t;
    const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    this.$("cats").innerHTML = ["all", "base", "frais", "epicerie"].map((c) => `<button data-do="cat" data-id="${c}" aria-pressed="${c === this.cat}">${t[c]}</button>`).join("");
    const list = PRODUCTS.filter((p) => (this.cat === "all" || p.cat === this.cat) && plain(`${p.fr} ${p.en} ${p.ln}`).includes(plain(this.query.trim())));
    this.$("none").hidden = list.length > 0;
    this.$("shelf").innerHTML = list.map((p) => {
      const left = page.stock(p), n = page.cart.get(p.id) || 0, name = page.label(p);
      const act = !left ? `<span class="out">${t.out}</span>` : n ? this.stepper(p.id, n, name, n >= left) : `<button class="add" data-do="add" data-id="${p.id}" aria-label="${t.add} : ${name}">${t.add}</button>`;
      return `<li class="${left ? "" : "gone"}"><div class="art" style="background:${p.bg}">${ART[p.art]}${left && left < 5 ? `<em>${t.left(left)}</em>` : ""}</div><h3>${name}</h3><p><span lang="ln">${p.ln}</span>, ${page.lang === "en" && p.sizeEn || p.size}</p><div class="buy"><strong>${money(p.price)}</strong>${act}</div></li>`;
    }).join("");
  }

  stepper(id, n, name, max) {
    const t = this.page.t;
    return `<span class="step"><button data-do="less" data-id="${id}" aria-label="${t.less} : ${name}">−</button><b>${n}</b><button data-do="add" data-id="${id}" aria-label="${t.more} : ${name}" ${max ? "disabled" : ""}>+</button></span>`;
  }

  drawCart() {
    const {page} = this, t = page.t, {items, total} = page.cartState();
    const count = items.reduce((s, l) => s + l.quantity, 0), show = this.receipt && page.lastOrder;
    this.$("lines").innerHTML = items.map((l) => `<li><span>${l.name}<small>${money(l.lineTotal)}</small></span>${this.stepper(l.id, l.quantity, l.name, l.quantity >= page.stock(find(l.id)))}</li>`).join("");
    this.$("empty").hidden = count > 0 || show;
    this.$("form").hidden = !count;
    this.$("total").textContent = money(total);
    this.$("receipt").hidden = !show;
    if (show) this.$("thanks").textContent = `${t.thanks(page.lastOrder)} ${t.total} : ${money(page.lastOrder.total)}.`;
    this.$("bar").hidden = !count;
    this.$("bar-count").textContent = t.items(count);
    this.$("bar-total").textContent = money(total);
  }

  drawDelivery() { this.$("where").hidden = new FormData(this.$("form")).get("fulfillment") !== "delivery"; }
}

export class App {
  static page = new ShopPage();
}

if (typeof document !== "undefined") App.view = new View(App.page);
