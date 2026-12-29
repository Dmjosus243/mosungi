// Le petit serveur qui garde la clé d'IA (Cloudflare Worker).
// Les pages lui envoient la conversation sans clé ; il ajoute la clé et appelle le fournisseur.
// Réglages : wrangler.toml. La clé, elle, s'enregistre avec : npx wrangler secret put LLM_KEY
const MAX_BYTES = 300_000;

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean);
    const cors = {"Vary": "Origin", ...(allowed.includes(origin) ? {"Access-Control-Allow-Origin": origin} : {})};
    const say = (status, text) => new Response(text, {status, headers: {...cors, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store"}});

    // L'en-tête Origin arrête les autres sites, pas un script : d'où les limites plus bas.
    if (!allowed.includes(origin)) return say(403, "This address may not use this AI server.");
    if (request.method === "OPTIONS") return new Response(null, {status: 204, headers: {...cors, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400"}});
    if (request.method !== "POST" || new URL(request.url).pathname !== "/v1/chat/completions") return say(404, "Not found.");
    if (!env.LLM_KEY || !env.LLM_URL || !env.LLM_MODEL || !env.PER_VISITOR || !env.ALL_VISITORS) return say(503, "The AI server is not set up yet.");

    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BYTES) return say(413, "This conversation is too long. Start a new chat. / Conversation trop longue : commencez-en une nouvelle.");
    let body;
    try { body = JSON.parse(raw); } catch { return say(400, "Invalid request."); }
    if (!Array.isArray(body?.messages) || !body.messages.length) return say(400, "Invalid request.");

    const visitor = request.headers.get("CF-Connecting-IP") || "unknown";
    const full = !(await env.PER_VISITOR.limit({key: visitor})).success || !(await env.ALL_VISITORS.limit({key: "all"})).success;
    if (full) return say(429, "Too many messages at once. Wait a minute, or add your own key in AI model settings. / Trop de messages : attendez une minute.");

    // Seuls ces champs partent, et le modèle est toujours celui du site.
    const {messages, tools, tool_choice, temperature} = body;
    let reply;
    try {
      reply = await fetch(`${env.LLM_URL.replace(/\/$/, "")}/chat/completions`, {
        method: "POST",
        headers: {"Content-Type": "application/json", "Authorization": `Bearer ${env.LLM_KEY}`},
        body: JSON.stringify({model: env.LLM_MODEL, messages, tools, tool_choice, temperature, stream: true, max_tokens: Number(env.MAX_TOKENS) || 4000}),
        signal: request.signal,
      });
    } catch { return say(502, "The AI provider did not answer. Try again. / L'IA n'a pas répondu, réessayez."); }
    if (!reply.ok) {
      // Le détail va dans le journal du serveur, pas chez le visiteur.
      console.error("provider", reply.status, (await reply.text()).slice(0, 500));
      return [402, 429].includes(reply.status)
        ? say(429, "This site's free AI allowance is used up for now. Add your own key in AI model settings, or use the planner above, which needs no AI. / L'IA offerte par le site est épuisée pour le moment.")
        : say(502, "The AI provider refused the request. Try again later. / L'IA a refusé la demande, réessayez plus tard.");
    }
    return new Response(reply.body, {headers: {...cors, "Content-Type": reply.headers.get("Content-Type") || "text/event-stream", "Cache-Control": "no-store"}});
  },
};
