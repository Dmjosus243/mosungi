# Mosungi: a neighbourhood food shop on the open agentic web

Built for the Open Agentic Web Challenge. *Mosungi* means "helper" in Lingala. The shop is the project; a small delivery site shows its agents working with those of another website, in the visitor's browser:

- **`mosungi/`**, a food shop. Visitors say what they want to cook, for how many people and with what budget, in French, English or Lingala.
- **`wewa-express/`**, a motorbike delivery service on another address. The shop's assistant asks it for fares, after the visitor agrees.

Both are demos: sample prices, no payment, no real delivery.

## The agents

| Agent | Site | Job | Can change something? |
| --- | --- | --- | --- |
| `accueil` | shop | Talks to the visitor, reads the catalogue, fills the basket, asks the others | The basket |
| `conseiller` | shop | Turns a dish, a number of people and a budget into a list with exact totals | No |
| `commande` | shop | Places the demo order, after a confirmation window | The order, with the visitor's approval |
| `wewa_accueil` | delivery | Gives fares and times to the 24 communes | No |

Prices, stock and totals come from the site's own functions, never from the model.

## Run it

Needs Node.js 22 or newer. Nothing to install.

```shell
npm start      # shop on http://127.0.0.1:8080, delivery on http://localhost:8081
npm test       # automatic tests, no AI key needed
npm run build  # after a change to a .hocon or agent-manifest.json file
npm run check  # conformance checks from the official kit
```

To chat, open **AI model settings** under the conversation and connect a provider. Use a key with a low spending limit. On `localhost` and `127.0.0.1` the runtime also keeps the key in a cookie that other local pages can read: when you finish, delete the setup under **Advanced settings**, then close the tab.

## Files to edit

- `mosungi/products.js`: products, prices, stock
- `wewa-express/fares.js`: delivery fares
- `mosungi/mosungi.hocon`: what each agent is told
- `mosungi/site-actions.js`: what the agents can do on the page

## Privacy and security

- The visitor's messages, the catalogue and the basket go to the AI provider the visitor picks. The key never goes to the delivery site.
- The shop never sends the name or address typed in the page's form to the assistant. In a chat order, the visitor writes them in the chat.
- The delivery site gets only the request shown on the consent card, and its network runs on the visitor's key.
- Other agentic sites can read the shop's catalogue and the delivery fares, nothing else.

## Known limits

- Basket changes made by the assistant are immediate and can be undone on the page. Only the order asks for confirmation.
- Orders live in the open page: reloading it starts again.
- Before hosting, replace `http://localhost:8081` with the delivery site's https address in `mosungi.hocon`, `agent-manifest.json` and `products.js`, then run `npm run build`.

## Credits

`runtime/` and `outils/` come from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (Apache-2.0). One change: `check_partner.mjs` loads the runtime from `mosungi/runtime`. `site.js` and part of the styles start from its templates. Fonts: Bowlby One and Figtree (SIL OFL).
