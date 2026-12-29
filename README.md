# Mosungi: a neighbourhood food shop on the open agentic web

Built for the Open Agentic Web Challenge. *Mosungi* means "helper" in Lingala. The shop is the project; a small delivery site shows its agents working with those of another website, in the visitor's browser:

- **`mosungi/`**, a food shop. Visitors say what they want to cook, for how many people and with what budget, in French, English or Lingala.
- **`wewa-express/`**, a motorbike delivery service on another address. The shop's assistant asks it for fares, after the visitor agrees.

Both are demos: sample prices, no payment, no real delivery.

## What is new here

1. **One budget across two websites, with no AI key.** Pick a dish, a number of people, a budget and a commune. The shop's page reads the fare live from the delivery site through its public action bridge, then adjusts the list so that food *and* delivery fit. Pondu and fufu for 6 with 25 000 FC: with pickup, peanuts replace the smoked fish (21 000 FC); delivered to Gombe, both go and the total is 23 500 FC. The agents use the same calculation, `plan_meal`.
2. **A limit the model cannot argue with.** The visitor sets the most the assistant may put in the basket. The page's code enforces it on every agent call, order included, whatever the prompt says.
3. **Every amount is checked.** After each answer, plain code (`proof.js`) compares the FC amounts with what the shop's tools, the partner and the visitor really gave, and says where each came from. An amount with no source is flagged. It shows that an amount exists in a source, not that it goes with the right product.

## The agents

| Agent | Site | Job | Can change something? |
| --- | --- | --- | --- |
| `accueil` | shop | Talks to the visitor, reads the catalogue, fills the basket, asks the others | The basket, with the visitor's approval |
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
npm run check  # are the generated files up to date?
npm run online -- https://shop.example https://delivery.example https://ai.example/v1   # makes dist/, ready to host
```

To chat, open **AI model settings** under the conversation and connect a provider. Use a key with a low spending limit. On `localhost` and `127.0.0.1` the runtime also keeps the key in a cookie that other local pages can read: when you finish, delete the setup under **Advanced settings**, then close the tab.

On the hosted site, visitors need no key: `serveur-ia/` is a small Cloudflare Worker that keeps the site's key on the server. Leave out the third address above to have each visitor connect their own.

## Files to edit

- `mosungi/products.js`: products, prices, stock
- `mosungi/recipes.js`: planned dishes and quantities per person
- `wewa-express/fares.js`: delivery fares
- `mosungi/mosungi.hocon`: what each agent is told
- `mosungi/site-actions.js`: what the agents can do on the page

To host both sites, follow `MISE-EN-LIGNE.md` (in French).

## Privacy and security

- The visitor's messages, the catalogue and the basket go to the AI provider the visitor picks. The key never goes to the delivery site.
- The shop never sends the name or address typed in the page's form to the assistant. In a chat order, the visitor writes them in the chat.
- From the chat, the delivery site gets only the request shown on the consent card, and its network runs on the visitor's key. From the planner, it gets only the commune's name, and only when the visitor picks one.
- Other agentic sites can read the shop's catalogue and the delivery fares, nothing else.

- Every change the assistant makes, to the basket or an order, first shows the visitor the site, the items and the new total.
- `npm run online` writes a Content-Security-Policy: the page runs only its own scripts.

## Known limits

- Orders live in the open page: reloading it starts again.
- Quantities per person in `recipes.js` are estimates.
- The two sites need two different https domains. `npm run online` writes the addresses and a `_headers` file for Netlify or Cloudflare Pages.

## Credits

`runtime/` and `outils/` come from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (Apache-2.0). Kit files this project does not use were removed; the runtime is unchanged. `check_partner.mjs` loads it from `mosungi/runtime`. `site.js` and part of the styles start from its templates. Fonts: Bowlby One and Figtree (SIL OFL).
