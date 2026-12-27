// Le planificateur sans clé d'IA. Il appelle les mêmes opérations que les agents : le tarif
// vient du site du livreur, par son pont public (bridge), et le calcul de App.page.planMeal.
import { App, money } from "./script.js";
import { COMMUNES, SHOP } from "./products.js";
import { RECIPES } from "./recipes.js";
import { ActionBridgeClient } from "./runtime/action-transport.js";

/** Lit le tarif sur le site du livreur. Une lecture ne change rien : on peut réessayer une fois. */
export const readFare = (commune) => askFare(commune).catch(() => askFare(commune));

/** Seul le nom de la commune part. */
async function askFare(commune) {
  const client = new ActionBridgeClient(new URL("bridge/action-bridge.html", SHOP.partner.url).href, SHOP.partner.name);
  try {
    await client.connect();
    const answer = await client.request("execute", {name: "get_delivery_fares", args: {commune}, requestId: crypto.randomUUID()});
    const fare = answer?.ok && answer.fares?.find((f) => f.commune === commune);
    // Une donnée d'un autre site : on ne garde que ce qui a la forme attendue.
    if (!fare || !Number.isInteger(fare.fee) || fare.fee < 0) throw new Error("Unexpected fare.");
    return {commune, fee: fare.fee, minutes: String(fare.minutes).replace(/[^\d-]/g, "")};
  } finally { client.dispose(); }
}

class Planner {
  constructor() {
    this.form = document.getElementById("plan-form");
    this.out = document.getElementById("plan");
    this.form.addEventListener("submit", (e) => { e.preventDefault(); this.run(); });
    this.out.addEventListener("click", (e) => { if (e.target.closest("#plan-apply")) this.apply(); });
    document.addEventListener("mosungi:lang", () => { this.labels(); this.draw(); });
    this.labels();
  }

  labels() {
    const {lang, t} = App.page, {dish, commune} = this.form.elements, old = [dish.value, commune.value];
    dish.replaceChildren(...RECIPES.map((r) => new Option(r[lang], r.id)));
    commune.replaceChildren(new Option(t.pickup, ""), ...COMMUNES.map((c) => new Option(c, c)));
    if (old[0]) dish.value = old[0];
    commune.value = old[1];
  }

  async run() {
    const f = new FormData(this.form), commune = f.get("commune"), button = this.form.querySelector("button");
    this.ask = {dish: f.get("dish"), people: Number(f.get("people")), budget: Number(f.get("budget"))};
    this.fare = null;
    this.failed = false;
    this.commune = commune;
    button.disabled = true;
    this.loading = Boolean(commune);
    this.draw();
    if (commune) {
      try { this.fare = await readFare(commune); } catch (error) { this.failed = true; console.warn("Delivery fare unavailable", error); }
    }
    button.disabled = false;
    this.loading = false;
    this.draw();
  }

  draw() {
    if (!this.ask) return;
    const {t} = App.page;
    // Pas de total tant que le tarif n'est pas lu : il serait sans la livraison.
    if (this.loading) { this.out.textContent = t.planAsking; return; }
    const plan = this.plan = App.page.planMeal({...this.ask, deliveryFee: this.fare?.fee || 0});
    if (!plan.ok && !plan.lines) { this.out.textContent = plan.reason; return; }
    const row = (a, b, small = "") => `<li><span>${a}${small && `<small>${small}</small>`}</span><b>${b}</b></li>`;
    this.out.innerHTML = `<ul>${plan.lines.map((l) => row(`${l.quantity} × ${l.name}`, money(l.lineTotal), l.size)).join("")}`
      + (this.fare ? row(`${t.delivery}, ${this.fare.commune}`, money(this.fare.fee), t.planLive(this.fare.minutes)) : "")
      + `</ul><p class="total"><span>${t.total}</span><strong>${money(plan.totalWithDelivery)}</strong></p>`
      + (this.failed ? `<p class="bad">${t.planNoFare}</p>` : "")
      + `<p class="${plan.withinBudget ? "good" : "bad"}">${plan.withinBudget ? t.planLeft(money(plan.left)) : t.planOver(money(-plan.left))}</p>`
      + plan.changes.map((c) => `<p>${c}</p>`).join("")
      + `<p>${t.planMore(plan.notSoldHere)}</p>`
      + (plan.lines.length ? `<button class="add" id="plan-apply">${t.planApply}</button>` : "");
  }

  apply() {
    const done = App.page.setQuantities(this.plan.lines.map(({id, quantity}) => ({id, quantity})));
    App.view.say(done);
    if (!done.ok) return;
    App.view.receipt = false;
    if (this.commune) {
      const order = document.getElementById("form").elements;
      order.fulfillment.value = "delivery";
      order.commune.value = this.commune;
      App.view.drawDelivery();
    }
    App.view.draw();
    document.getElementById("panier").scrollIntoView({block: "start"});
  }
}

if (typeof document !== "undefined") new Planner();
