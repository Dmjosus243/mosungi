// Le catalogue de la boutique. C'est LE fichier à modifier pour changer
// un prix, un stock ou un produit. Les prix sont en francs congolais (FC).
// `ln` est le nom en lingala : à relire par une personne qui le parle.
export const PRODUCTS = [
  {id: "riz", fr: "Riz blanc", en: "White rice", ln: "Loso", size: "5 kg", price: 18000, stock: 14, cat: "base", art: "riz", bg: "#ffc62b"},
  {id: "fufu", fr: "Farine de manioc", en: "Cassava flour", ln: "Fufu", size: "1 kg", price: 3000, stock: 30, cat: "base", art: "fufu", bg: "#f2553d"},
  {id: "semoule", fr: "Farine de maïs", en: "Maize flour", ln: "Fufu ya masangu", size: "1 kg", price: 3200, stock: 25, cat: "base", art: "semoule", bg: "#8fd0ee"},
  {id: "haricots", fr: "Haricots", en: "Beans", ln: "Madesu", size: "1 kg", price: 6000, stock: 18, cat: "base", art: "haricots", bg: "#ffc62b"},
  {id: "chikwangue", fr: "Chikwangue", en: "Cassava loaf", ln: "Kwanga", size: "1 pièce", sizeEn: "1 piece", price: 1500, stock: 20, cat: "frais", art: "chikwangue", bg: "#8fd0ee"},
  {id: "pondu", fr: "Feuilles de manioc", en: "Cassava leaves", ln: "Pondu", size: "1 botte", sizeEn: "1 bunch", price: 2000, stock: 12, cat: "frais", art: "pondu", bg: "#ffc62b"},
  {id: "plantain", fr: "Bananes plantains", en: "Plantains", ln: "Makemba", size: "6 pièces", sizeEn: "6 pieces", price: 5000, stock: 9, cat: "frais", art: "plantain", bg: "#f2553d"},
  {id: "poisson", fr: "Poisson fumé", en: "Smoked fish", ln: "Mbisi", size: "500 g", price: 9000, stock: 4, cat: "frais", art: "poisson", bg: "#8fd0ee"},
  {id: "huile", fr: "Huile de palme", en: "Palm oil", ln: "Mafuta ya mbila", size: "1 L", price: 5500, stock: 16, cat: "epicerie", art: "huile", bg: "#8fd0ee"},
  {id: "tomate", fr: "Concentré de tomate", en: "Tomato paste", ln: "Tomati", size: "400 g", price: 4000, stock: 22, cat: "epicerie", art: "tomate", bg: "#ffc62b"},
  {id: "arachides", fr: "Arachides", en: "Peanuts", ln: "Nguba", size: "500 g", price: 3500, stock: 15, cat: "epicerie", art: "arachides", bg: "#f2553d"},
  {id: "sucre", fr: "Sucre", en: "Sugar", ln: "Sukali", size: "1 kg", price: 4500, stock: 0, cat: "epicerie", art: "sucre", bg: "#ffc62b"},
];

export const SHOP = {
  name: "Mosungi",
  commune: "Lemba",
  hours: {opens: "08:00", closes: "20:00", days: "7/7"},
  currency: "FC",
  // Le livreur partenaire : un autre site agentique, sur une autre adresse.
  partner: {name: "Wewa Express", url: "http://localhost:8081/"},
};

export const COMMUNES = ["Bandalungwa", "Barumbu", "Bumbu", "Gombe", "Kalamu", "Kasa-Vubu", "Kimbanseke", "Kinshasa", "Kintambo", "Kisenso", "Lemba", "Limete", "Lingwala", "Makala", "Maluku", "Masina", "Matete", "Mont-Ngafula", "Ndjili", "Ngaba", "Ngaliema", "Ngiri-Ngiri", "Nsele", "Selembao"];
