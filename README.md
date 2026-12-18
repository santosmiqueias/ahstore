# AH Store

Site da AH Store (Teresina, PI): vitrine, sacola e pagamento online.

- Site: https://santosmiqueias.github.io/ahstore/ (GitHub Pages) e https://ahstore-loja.vercel.app (Vercel)
- Pagamento: Mercado Pago Checkout Pro, pela função `api/checkout.js` na Vercel.

## Pagamento online

1. Na Vercel, abra o projeto **ahstore-loja** → Settings → Environment Variables.
2. Crie `MP_ACCESS_TOKEN` com o Access Token de **produção** da conta Mercado Pago da loja
   (Mercado Pago Developers → Suas integrações → Credenciais de produção). Marque Production.
3. Faça um novo deploy (Deployments → Redeploy).

Sem essa variável, o botão "Pagar no site" mostra um aviso e o cliente finaliza pelo WhatsApp.

Antes de entregar um pedido, confira o pagamento no app do Mercado Pago: a tela de
"pagamento aprovado" do site serve só de aviso para o cliente.

## Mudou produtos ou preços?

Os preços cobrados vêm de `api/_produtos.json`. Depois de editar a lista `const P` no
`index.html`, rode:

    node scripts/gerar-produtos.mjs

e envie os dois arquivos.
