// Les opérations de la boutique que les agents peuvent appeler (website_<nom>).
// Chacune appelle la même méthode de App.page que les boutons de la page.
import { App } from "./script.js";
import { COMMUNES } from "./products.js";

const page = App.page;
const none = {type: "object", properties: {}, additionalProperties: false};
const id = {type: "string", enum: page.catalogIds(), description: "Product id from website_get_shop_state."};
const list = (min) => ({
  type: "array", minItems: 1, maxItems: page.catalogIds().length,
  items: {type: "object", additionalProperties: false, required: ["id", "quantity"], properties: {id, quantity: {type: "integer", minimum: min, maximum: 99}}},
});

const ACTIONS = [
  {
    name: "get_shop_state",
    description: "Read the products (ids, French, English and Lingala names, sizes, prices, stock), the basket with its version and total, the opening hours, the current time, the delivery partner's link and the latest demo order. Call it before answering about any of these, and again in each turn that needs it: the visitor can also use the page.",
    effect: "read", inputSchema: none,
    execute: () => page.getState(),
  },
  {
    name: "price_list",
    description: "Compute the exact total of a shopping list without changing the basket, and check the stock and the budget. Returns each line, the total, and withinBudget and left when a budget is given, or ok false with a reason. Use ids from website_get_shop_state.",
    effect: "read",
    inputSchema: {type: "object", additionalProperties: false, required: ["items"], properties: {items: list(1), budget: {type: "integer", minimum: 0, description: "The visitor's budget in FC, if they gave one."}}},
    execute: ({items, budget}) => page.priceList(items, budget),
  },
  {
    name: "add_to_cart",
    description: "Call it only when the visitor asks, with an id from website_get_shop_state. Adds a quantity of one product to the visible basket and keeps the rest. Returns the basket with its new version, or ok false with a reason. Does not place an order.",
    effect: "write",
    inputSchema: {type: "object", additionalProperties: false, required: ["id", "quantity"], properties: {id, quantity: {type: "integer", minimum: 1, maximum: 99}}},
    execute: (a) => page.addItem(a.id, a.quantity),
  },
  {
    name: "set_cart_quantities",
    description: "Call it only when the visitor asks to put a whole list in the basket, or to change or remove products. Sets the exact quantity of each listed product; 0 removes it, and products not listed stay as they are. Checks every line before changing any. Returns the basket with its new version, or ok false with a reason.",
    effect: "write",
    inputSchema: {type: "object", additionalProperties: false, required: ["items"], properties: {items: list(0)}},
    execute: ({items}) => page.setQuantities(items),
  },
  {
    name: "place_demo_order",
    description: "Place the demo order for the whole basket. Needs the visitor's name and pickup or delivery; for delivery also the commune and an address or landmark. In the turn you call it, first call website_get_shop_state and wait for its result: this needs the current basket version, and results from earlier turns are not kept. The browser asks the visitor to confirm. Refuses a stale expectedVersion. Returns the order with its number. No payment is taken.",
    effect: "irreversible",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["customerName", "fulfillment", "expectedVersion"],
      properties: {
        customerName: {type: "string", maxLength: 80, description: "The name the visitor gave."},
        fulfillment: {type: "string", enum: ["pickup", "delivery"]},
        commune: {type: "string", enum: COMMUNES, description: "Only for delivery."},
        address: {type: "string", maxLength: 200, description: "The address or landmark the visitor gave. Only for delivery."},
        expectedVersion: {type: "integer", minimum: 0, description: "The basket version read in this turn."},
      },
    },
    execute: (args) => page.placeOrder(args),
  },
];

export const registerActions = (actions) => ACTIONS.forEach((a) => actions.register(a));
