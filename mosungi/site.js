// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup from assistant-section.html.
import { App, money } from "./script.js";
import { proof } from "./site-actions.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  /**
   * The first chat message once the visitor has a key: what the assistant can do here.
   */
  static get GREETING() {
    return App.page.lang === "en"
      ? "Hello! Tell me what you want to cook, for how many people and with what budget. I can also fill your basket, ask Wewa Express for the delivery fare and prepare your order. You can write in French, English or Lingala."
      : "Mbote ! Dites-moi ce que vous voulez cuisiner, pour combien de personnes et avec quel budget. Je peux aussi remplir le panier, demander le prix de la livraison à Wewa Express et préparer la commande. Écrivez en français, en lingala ou en anglais.";
  }

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings. With no irreversible action,
   * leave this empty.
   */
  static get DIALOGS() {
    const basket = App.page.lang === "en"
      ? {title: "Change your basket?", sentence: "The assistant wants to make this change. Nothing is ordered.", confirm: "Change the basket", decline: "Leave it as it is"}
      : {title: "Modifier votre panier ?", sentence: "L'assistant propose ce changement. Rien n'est commandé.", confirm: "Modifier le panier", decline: "Ne rien changer"};
    const words = App.page.lang === "en"
      ? {place_demo_order: {title: "Place this order?", sentence: "This is a demo shop: nothing is paid or delivered.", confirm: "Place the order", decline: "Don't order"}}
      : {place_demo_order: {title: "Passer cette commande ?", sentence: "C'est une boutique de démonstration : rien n'est payé ni livré.", confirm: "Passer la commande", decline: "Ne pas commander"}};
    return {...words, add_to_cart: basket, set_cart_quantities: basket};
  }

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      booted.engine.trace.addEventListener("event", (e) => AssistantMount.watch(e.detail, booted.engine.top?.network));
      const needsKey = AssistantMount.needsKey(booted.engine);
      const say = () => { status.textContent = needsKey
        ? (App.page.lang === "en" ? "Assistant needs your AI provider key. Add it in AI model settings below." : "L'assistant a besoin d'une clé d'IA. Ajoutez-la dans « AI model settings », sous la conversation.")
        : (App.page.lang === "en" ? "Assistant connected to this page." : "L'assistant est prêt."); };
      say();
      document.addEventListener("mosungi:lang", say);
      if (!needsKey) {
        AssistantMount.greet();
        // Le message d'accueil suit la langue de la page.
        document.addEventListener("mosungi:lang", AssistantMount.greet);
      }
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      status.textContent = (App.page.lang === "en" ? "The assistant could not load. You can still use the page directly." : "L'assistant n'a pas pu se charger. La page reste utilisable sans lui.");
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Check the FC amounts of each answer against what the tools really returned.
   *
   * :param event: One event of the runtime's trace.
   * :param network: This site's agent network.
   */
  static watch(event, network) {
    const box = document.querySelector("#proof");
    if (event.kind === "run" && event.phase === "start") {
      box.textContent = "";
      proof.recordVisitor(event.input);
    }
    if (event.kind !== "agent_result" || !network) {
      return;
    }
    if (event.network !== network.name) {
      proof.recordText(event.text, "partner");
    } else if (event.agent === network.findFrontMan()) {
      const {bad, text} = AssistantMount.proofLine(proof.check(`${event.text} ${JSON.stringify(event.presentation || "")}`));
      box.className = bad ? "bad" : "good";
      box.textContent = text;
    }
  }

  /**
   * Word the result of a check. An answer with no amount gets no line.
   */
  static proofLine(found) {
    const t = App.page.t;
    const parts = Object.keys(t.proofFrom).filter((k) => found[k].length).map((k) => `${found[k].length} ${t.proofFrom[k]}`);
    const bad = found.unknown.length > 0;
    return {bad, text: [parts.length ? t.proofOk(parts.join(", ")) : "", bad ? t.proofBad(found.unknown.map(money).join(", ")) : ""].filter(Boolean).join(" ")};
  }

  /**
   * Tell whether the chat needs the visitor's key before it can answer. This is the same
   * test as the runtime's "API key required" badge in runtime/ui.js.
   *
   * :param engine: The runtime's engine.
   * :return: True when the site uses a real model, does not pay for it, and has no key.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /**
   * Replace the runtime's general first chat message with GREETING. "New chat" keeps the
   * first message, so the greeting stays for the whole visit.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
    }
  }

  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions listed
   * in DIALOGS gets this page's dialog. Anything else, such as a partner site's action,
   * gets the runtime's own dialog.
   *
   * :param items: The actions waiting for confirmation, each with action, origin, effect
   *   and arguments.
   * :return: True when the visitor confirms.
   * :raises Error: The site's reason, when its own check refuses the action, or when a
   *   chat form bundles one of this page's DIALOGS actions with other actions.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // This page's dialog shows one action with its details and runs the site's own check.
    // A chat form that bundles such an action with others would skip both, so nothing
    // runs.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    // A partner's action can have the same name as one of this page's. It gets the
    // runtime's dialog, which names the partner's origin, and this page's check never runs.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // A dialog would offer a button that cannot work. The runtime runs nothing
        // and gives the agent this reason as an "Error from tool" message.
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Ask the visitor, with the runtime's consent card, whether to contact a partner site.
   * Focus the card while it waits, then put focus back in the chat.
   *
   * :param info: What the card shows, such as the partner's label and host and the request.
   * :return: The card's answer, unchanged: "allow", "always" or "decline". The runtime
   *   declines the call when this returns anything else.
   */
  static async consent(info) {
    // defaultConsent() adds the card at once. The card has no role, and the stylesheet
    // hides the status line while it waits, so name the card and focus its title.
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Name the newest consent card after its title, for screen readers. Move focus to that
   * title when focus is in the chat or on the page body, not from the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // A visitor typing in the page's own form keeps focus, and their keystrokes.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    // tabIndex -1 lets the title take focus. Enter cannot activate a title, so a stray
    // Enter answers nothing.
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Work out what the dialog says for one action: its words from DIALOGS, the readable
   * details and the exact call. This is plain data, so tests can check it.
   *
   * :param item: An action waiting for confirmation, with action, origin, effect and
   *   arguments.
   * :return: The title, sentence, button labels, details, exact call text and the
   *   site's refusal, if any.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      // La destination, demandée par la spécification avant toute écriture.
      details: Object.keys(details).length ? {"Site": new URL(item.origin).host, ...details} : details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action, such as items, total, name,
   * email and what undoing it would cost, from the page's own read-only operations, so
   * no rule is copied here. When the operation's own check refuses the call, return
   * {refusal: reason}, and review() opens no dialog.
   *
   * :param action: The action name.
   * :param args: The action's arguments.
   * :return: Details by label, {refusal: reason}, or {} when the action has none.
   */
  static reviewDetails(action, args) {
    const en = App.page.lang === "en";
    if (action === "add_to_cart" || action === "set_cart_quantities") {
      const items = action === "add_to_cart" ? [{id: args.id, quantity: (App.page.cart.get(args.id) || 0) + args.quantity}] : args.items;
      const change = App.page.byAgent(() => App.page.checkCart(items));
      if (!change.ok) {
        return {refusal: change.reason};
      }
      return {
        ...Object.fromEntries(change.lines.map((l) => [l.name, `${l.before} → ${l.quantity}`])),
        [en ? "New basket total" : "Nouveau total du panier"]: money(change.total),
      };
    }
    if (action !== "place_demo_order") {
      return {};
    }
    const check = App.page.byAgent(() => App.page.checkOrder(args));
    if (!check.ok) {
      return {refusal: check.reason};
    }
    const details = {
      [en ? "Items" : "Articles"]: check.items.map((l) => `${l.quantity} × ${l.name} (${money(l.lineTotal)})`).join(", "),
      "Total": money(check.total),
      [en ? "Name" : "Nom"]: check.name,
      [en ? "Delivery" : "Réception"]: check.fulfillment === "pickup" ? App.page.t.pickup : `${check.commune}, ${check.address}`,
    };
    if (check.fulfillment === "delivery") {
      details[en ? "Delivery fee" : "Prix de la livraison"] = App.page.t.fee;
    }
    return details;
  }

  /**
   * Open the confirmation dialog: a question, a plain sentence, the readable details,
   * the exact call under "Technical details", and two buttons.
   *
   * :param content: What the dialog says, from dialogContent().
   * :param resolve: Receives true when the visitor confirms, and false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    // Start on the heading, which Enter cannot activate, so a stray Enter confirms nothing.
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      // Without readable details, open the exact call, so the visitor still sees it.
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    // Escape also closes the dialog, without "confirm".
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Remove the closed dialog and report the visitor's choice.
   *
   * :param dialog: The dialog that just closed.
   * :param resolve: Receives true when the visitor pressed the confirm button.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Put focus back in the chat input when a dialog or the consent card left it on the
   * page body. A chat form disables its controls when it is sent, so focus can fall to
   * the body, and the next Tab would start at the top of the page.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  await AssistantMount.start();
}
