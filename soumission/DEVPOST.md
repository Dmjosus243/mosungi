# Devpost submission kit

Deadline: Monday, January 11, 2027, 8:00 am Pacific = **17:00 in Kinshasa**. Aim to submit on January 9.

## Tagline

Tell your neighbourhood shop what you want to cook and what you can spend. Its agents do the rest, with the delivery rider's.

## Description (paste into Devpost, then make it yours)

### What it does

Mosungi ("helper" in Lingala) is a small food shop in Kinshasa, as an open agentic website. A visitor writes, in French, English or Lingala, "pondu and fufu for 6 people, delivered to Gombe, 25,000 francs in all". The shop's agents plan the dish, ask the agent of another website, Wewa Express, for the motorbike fare, and fit the food and the delivery into one budget. With the visitor's approval they then fill the basket and place a demo order.

### The problem

A family shops with a fixed amount of cash. Food and delivery are priced in two different places, so the real total often comes too late. A small shop cannot afford an app that connects them. With the open agentic web, two plain websites can work together in the visitor's browser.

### How it is built

- **Four agents, two sites.** `accueil` talks to the visitor, `conseiller` plans the meal, and `commande` is the only one that can order. `wewa_accueil` belongs to the delivery site and is loaded from its address at run time, after the visitor agrees.
- **Static files.** Each site publishes an `agent-manifest.json` and a network definition, and runs the agentic-web runtime in the browser. A small Cloudflare Worker only keeps the AI key secret, so nobody needs a key to try it.
- **Real site actions.** Agents use the same functions as the page's buttons. Prices, stock and totals come from code, never from the model.

### What is different

1. **One budget across two websites.** The list changes when the fare changes: cheaper swaps first, then optional items.
2. **A limit the model cannot argue with.** The visitor sets the most the assistant may put in the basket, and code enforces it.
3. **Every amount is checked.** After each answer, plain code looks for the source of each amount: the shop, the partner or the visitor. An amount with no source is flagged.
4. **It still works without AI.** The planner reads the live fare from the other site through its public bridge.

### Limits

This is a demo: sample prices, no payment, no real delivery. Quantities per person are estimates.

### Built with

JavaScript, HTML, CSS, the agentic-web kit and runtime by Cognizant AI Lab (Apache-2.0), Cloudflare Pages and Workers, Otari. Written with help from Claude.

## Testing instructions

1. Open <SHOP URL>. No account or key is needed. Choose **English** at the top right.
2. In "Say what you need", send: `Pondu and fufu for 6 people, delivered to Gombe, 25,000 FC in all.`
3. Select **Allow** when the chat asks to contact Wewa Express.
4. Send: `Put it in my basket.` Then confirm in the window.
5. Send: `Place the order for pickup. My name is Grace.` Then confirm. The order number starts with MS-.
6. Select **Developer** to see the agents, both sites and each step.
7. Without AI: use "Your dish, your budget" at the top of the page.

Second site: <DELIVERY URL>. Agent files: <SHOP URL>/agent-manifest.json and <SHOP URL>/mosungi.network.json.

## Video script (about 1 min 40; the limit is 2 minutes)

You must appear by voice, explaining the project yourself. Speak English, or speak French with English subtitles.

| Time | Show | Say |
| --- | --- | --- |
| 0:00 | The shop, in English | "Hi, I'm <your name>, from Kinshasa. When you shop here, you have a fixed amount of cash. Food is priced in one place and delivery in another. Mosungi puts them together." |
| 0:15 | Type the pondu request | "I ask for pondu and fufu for six, delivered to Gombe, for twenty-five thousand francs in all." |
| 0:25 | The consent card, then Allow | "The shop's agent does not know the fare. It asks the agent of another website, and it asks me first." |
| 0:40 | The list and the total | "Now food and delivery fit in one budget. The totals come from the site's code, and each amount is checked against its source." |
| 0:55 | Put it in the basket, confirm | "Nothing changes without my approval. I see the site, the items and the new total." |
| 1:10 | Set a limit, ask for more | "I can also set a limit. Even if I ask the assistant to go over it, the page refuses." |
| 1:20 | Developer view | "Here are the agents. These three belong to the shop. This one was loaded from the delivery site, and it runs in my browser." |
| 1:32 | The two sites | "Two small websites that share no server, working together. That is Mosungi." |

Before recording: close every other tab, because other brands and videos must not appear. No music. Hide your API key and personal bookmarks.

## Checklist

- [ ] Eligibility confirmed by the organisers
- [ ] Both sites online, and the chat answers without a key in a private window
- [ ] <SHOP URL>, <DELIVERY URL> and <your name> replaced above
- [ ] Lingala names, prices and recipes checked
- [ ] Video public on YouTube, under 2 minutes
- [ ] At least one screenshot: the consent card, the basket confirmation, the Developer view
- [ ] Otari used: add your Otari account email and one or two sentences on a problem you met and how to improve it
- [ ] Submitted, and Devpost shows the confirmation
