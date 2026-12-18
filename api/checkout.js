// Cria o pagamento no Mercado Pago (Checkout Pro) a partir da sacola do site.
// Os preços vêm de _produtos.json, nunca do navegador.
// Precisa da variável de ambiente MP_ACCESS_TOKEN (Vercel > Settings > Environment Variables).
const PRODUTOS = require("./_produtos.json");

const SITES = ["https://santosmiqueias.github.io", "https://ahstore-loja.vercel.app"];
const PADRAO = "https://santosmiqueias.github.io/ahstore/";

function base(origin) {
  if (origin === "https://santosmiqueias.github.io") return PADRAO;
  if (origin && (SITES.includes(origin) || /^https:\/\/ahstore-loja[-a-z0-9]*\.vercel\.app$/.test(origin))) return origin + "/";
  return PADRAO;
}

const txt = (v, max) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

module.exports = async (req, res) => {
  const origin = req.headers.origin || "";
  if (SITES.includes(origin) || /^https:\/\/ahstore-loja[-a-z0-9]*\.vercel\.app$/.test(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ erro: "Use POST" });

  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return res.status(503).json({ erro: "Pagamento online ainda não configurado. Finalize pelo WhatsApp." });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || !Array.isArray(body.itens) || !body.itens.length || body.itens.length > 40)
    return res.status(400).json({ erro: "Sacola inválida" });

  const items = [];
  for (const it of body.itens) {
    const p = PRODUTOS[it && it.id];
    const k = Number.isInteger(it.k) ? it.k : 0;
    const q = Number.isInteger(it.q) ? it.q : 0;
    const op = p && p.o[k];
    if (!op || q < 1 || q > 20) return res.status(400).json({ erro: "Produto inválido na sacola" });
    if (op[1] == null) return res.status(400).json({ erro: `"${p.n}" tem preço a consultar. Finalize pelo WhatsApp.` });
    items.push({
      id: `${it.id}-${k}`,
      title: (p.n + (op[0] === "Unidade" ? "" : ` (${op[0]})`)).slice(0, 250),
      quantity: q,
      unit_price: Number(op[1]),
      currency_id: "BRL",
    });
  }

  const nome = txt(body.nome, 80), tel = txt(body.tel, 30), entrega = txt(body.entrega, 40), endereco = txt(body.endereco, 200);
  if (!nome || !tel) return res.status(400).json({ erro: "Informe seu nome e WhatsApp" });

  const pedido = "AH" + Date.now().toString(36).toUpperCase();
  const volta = base(origin);
  const pref = {
    items,
    payer: { name: nome },
    external_reference: pedido,
    statement_descriptor: "AHSTORE",
    back_urls: {
      success: `${volta}?pagamento=aprovado&pedido=${pedido}`,
      pending: `${volta}?pagamento=pendente&pedido=${pedido}`,
      failure: `${volta}?pagamento=falhou&pedido=${pedido}`,
    },
    auto_return: "approved",
    metadata: { pedido, nome, whatsapp: tel, entrega, endereco },
    additional_info: `Cliente: ${nome} | WhatsApp: ${tel} | ${entrega}${endereco ? " | " + endereco : ""}`.slice(0, 600),
  };

  try {
    const r = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-Idempotency-Key": pedido },
      body: JSON.stringify(pref),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.init_point) {
      console.error("mercadopago", r.status, JSON.stringify(d).slice(0, 500));
      return res.status(502).json({ erro: "Não foi possível abrir o pagamento agora. Tente de novo ou finalize pelo WhatsApp." });
    }
    return res.status(200).json({ url: d.init_point, pedido });
  } catch (e) {
    console.error("mercadopago", e && e.message);
    return res.status(502).json({ erro: "Não foi possível abrir o pagamento agora. Tente de novo ou finalize pelo WhatsApp." });
  }
};
