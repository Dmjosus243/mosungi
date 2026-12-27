// Les plats que la boutique sait planifier. `per` est la part d'un paquet par personne.
// `swap` est le remplaçant moins cher ; `optional` peut être retiré si le budget manque.
// `more` : ce que le plat demande et que la boutique ne vend pas.
// Les quantités sont des estimations : à relire par une personne qui cuisine ces plats.
export const RECIPES = [
  {id: "pondu", fr: "Pondu et fufu", en: "Pondu (cassava leaves) and fufu", items: [{id: "pondu", per: 0.5}, {id: "fufu", per: 0.3}, {id: "huile", per: 0.1}, {id: "poisson", per: 0.15, swap: "arachides", optional: true}], more: {fr: "oignons, sel", en: "onions, salt"}},
  {id: "madesu", fr: "Madesu et riz", en: "Madesu (beans) and rice", items: [{id: "haricots", per: 0.12}, {id: "riz", per: 0.025}, {id: "huile", per: 0.08}, {id: "tomate", per: 0.1, optional: true}], more: {fr: "oignons, sel", en: "onions, salt"}},
  {id: "mbisi", fr: "Poisson fumé et makemba", en: "Smoked fish and plantains", items: [{id: "poisson", per: 0.25}, {id: "plantain", per: 0.3}, {id: "huile", per: 0.08}, {id: "tomate", per: 0.1, optional: true}], more: {fr: "oignons, piment, sel", en: "onions, chilli, salt"}},
  {id: "muamba", fr: "Sauce arachide et chikwangue", en: "Peanut sauce and chikwangue", items: [{id: "arachides", per: 0.2}, {id: "chikwangue", per: 1, swap: "semoule"}, {id: "tomate", per: 0.1}, {id: "huile", per: 0.05, optional: true}], more: {fr: "oignons, piment, sel", en: "onions, chilli, salt"}},
];
