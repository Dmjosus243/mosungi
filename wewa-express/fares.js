// Les tarifs au départ de Lemba, en francs congolais (FC). Ce sont des exemples.
// `fee` est le prix, `min` et `max` la durée en minutes.
const ZONES = [
  {fee: 2500, min: 10, max: 20, communes: ["Lemba", "Ngaba", "Matete"]},
  {fee: 4000, min: 20, max: 40, communes: ["Limete", "Makala", "Kisenso", "Kalamu", "Bumbu", "Selembao", "Ngiri-Ngiri"]},
  {fee: 6000, min: 30, max: 60, communes: ["Kasa-Vubu", "Bandalungwa", "Barumbu", "Kinshasa", "Lingwala", "Gombe", "Kintambo", "Ndjili", "Masina"]},
  {fee: 9000, min: 45, max: 90, communes: ["Ngaliema", "Mont-Ngafula", "Kimbanseke", "Nsele"]},
  {fee: 15000, min: 90, max: 150, communes: ["Maluku"]},
];

export const FROM = "Lemba";
export const FARES = ZONES.flatMap(({communes, ...z}) => communes.map((commune) => ({commune, ...z}))).sort((a, b) => a.commune.localeCompare(b.commune));
export const COMMUNES = FARES.map((f) => f.commune);

/** Le tarif d'une commune, ou tous les tarifs. */
export function readFares({commune} = {}) {
  const list = commune ? FARES.filter((f) => f.commune === commune) : FARES;
  if (!list.length) return {ok: false, reason: "Commune inconnue. / Unknown commune."};
  return {ok: true, from: FROM, currency: "FC", payment: "cash to the rider on arrival", demo: true, fares: list.map((f) => ({commune: f.commune, fee: f.fee, minutes: `${f.min}-${f.max}`}))};
}

/** L'action partagée par la page et par le pont (bridge). */
export const FARES_ACTION = {
  name: "get_delivery_fares",
  description: "Read the delivery fare in FC and the time in minutes from Lemba to one commune, or to every commune when none is given. Call it before answering about any fare or time.",
  effect: "read",
  inputSchema: {type: "object", additionalProperties: false, properties: {commune: {type: "string", enum: COMMUNES, description: "The commune. Leave it out for all of them."}}},
  execute: readFares,
};
