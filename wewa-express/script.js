// La page du livreur : choisir une commune, lire le prix et la durée.
import { FARES, COMMUNES, FROM } from "./fares.js";

const TEXT = {
  fr: {tagline: "Vos courses à moto, de Lemba à toute la ville.", to: "Livrer à", from: `Départ : ${FROM}`, pay: "Payé au livreur, en espèces, à l'arrivée.", all: "Tous les tarifs", min: "min",
    ask: "Une question ?", askSub: "L'assistant connaît les tarifs et les durées.", askNote: "Vos messages sont envoyés au fournisseur d'IA indiqué dans les réglages.", demo: "Service de démonstration : aucune livraison réelle, tarifs d'exemple. D'autres sites agentiques, comme la boutique Mosungi, peuvent interroger ces tarifs."},
  en: {tagline: "Your shopping by motorbike, from Lemba to the whole city.", to: "Deliver to", from: `From: ${FROM}`, pay: "Paid to the rider in cash on arrival.", all: "All fares", min: "min",
    ask: "Any question?", askSub: "The assistant knows the fares and times.", askNote: "Your messages go to the AI provider shown in the settings.", demo: "Demo service: no real delivery, sample fares. Other agentic websites, such as the Mosungi shop, can ask for these fares."},
};
const money = (n) => `${String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0")}\u00a0FC`;

export class App {
  static page = {lang: typeof navigator === "undefined" || /^fr/i.test(navigator.language || "") ? "fr" : "en"};
}

function draw() {
  const t = TEXT[App.page.lang], $ = (id) => document.getElementById(id);
  document.documentElement.lang = App.page.lang;
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t[el.dataset.t];
  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", b.dataset.lang === App.page.lang);
  const f = FARES.find((x) => x.commune === $("commune").value);
  $("fee").textContent = money(f.fee);
  $("time").textContent = `${f.min} à ${f.max} ${t.min}`.replace(" à ", App.page.lang === "en" ? " to " : " à ");
  $("fares").innerHTML = FARES.map((x) => `<li><span>${x.commune}</span><b>${money(x.fee)}</b></li>`).join("");
}

if (typeof document !== "undefined") {
  const s = document.getElementById("commune");
  s.replaceChildren(...COMMUNES.map((c) => new Option(c, c, false, c === "Gombe")));
  s.addEventListener("change", draw);
  for (const b of document.querySelectorAll("[data-lang]")) b.addEventListener("click", () => { App.page.lang = b.dataset.lang; draw(); document.dispatchEvent(new Event("wewa:lang")); });
  draw();
}
