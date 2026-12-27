// Le contrôle des montants. Un modèle d'IA peut inventer un prix : cette classe retient
// chaque nombre réellement rendu par la boutique, le livreur ou le visiteur, puis relit la
// réponse de l'assistant. Aucun modèle n'intervient.
// Limite : elle prouve qu'un montant existe dans une source, pas qu'il va avec le bon produit.
const AMOUNT = /(\d{1,3}(?:[\s\u00a0\u202f.,]\d{3})+|\d+)\s*(?:FC|CDF|francs?)(?![a-z])/gi;
const RANK = ["shop", "partner", "visitor"];

export class Proof {
  constructor() { this.known = new Map(); }

  /** Les montants en FC d'un texte. */
  static amounts(text) {
    return [...new Set([...String(text).replace(/[*_`]/g, "").matchAll(AMOUNT)].map((m) => Number(m[1].replace(/\D/g, ""))))];
  }

  note(amount, source) {
    const old = this.known.get(amount);
    if (!old || RANK.indexOf(source) < RANK.indexOf(old)) this.known.set(amount, source);
  }

  /** Retient tous les nombres d'un résultat d'outil, et rend ce résultat. */
  record(value, source = "shop") {
    if (typeof value === "number") this.note(value, source);
    else if (typeof value === "string") this.recordText(value, source); // une raison de refus cite un montant
    else if (value && typeof value === "object") for (const v of Object.values(value)) this.record(v, source);
    return value;
  }

  /**
   * Retient le résultat d'une opération demandée par un agent. Le budget et le prix de la
   * livraison y sont recopiés des arguments du modèle : ils ne prouvent rien. Si ce prix
   * n'a pas de source, les totaux calculés avec lui n'en ont pas non plus.
   */
  recordCall(args, result) {
    const {budget, deliveryFee, totalWithDelivery, left, ...own} = result;
    this.record(own);
    if (!args.deliveryFee || this.known.has(args.deliveryFee)) this.record({totalWithDelivery, left});
    return result;
  }

  recordText(text, source) { for (const n of Proof.amounts(text)) this.note(n, source); }

  /** Les nombres du visiteur, même écrits sans « FC » : « budget 25 000 ». */
  recordVisitor(text) { for (const m of String(text).matchAll(/\d{1,3}(?:[\s\u00a0\u202f.,]\d{3})+|\d+/g)) this.note(Number(m[0].replace(/\D/g, "")), "visitor"); }

  check(text) {
    const found = {shop: [], partner: [], visitor: [], unknown: []};
    for (const n of Proof.amounts(text)) found[this.known.get(n) || "unknown"].push(n);
    return found;
  }
}
