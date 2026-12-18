// Gera api/_produtos.json a partir da lista de produtos (const P) do index.html.
// Rode sempre que mudar produtos ou preços:  node scripts/gerar-produtos.mjs
import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const ini = html.indexOf("const P=[");
const fim = html.indexOf("\n];", ini);
if (ini < 0 || fim < 0) throw new Error("Lista de produtos não encontrada");
const P = Function(`"use strict";return ${html.slice(ini + 8, fim + 2)};`)();
const out = {};
for (const x of P) out[x.id] = { n: x.n, o: x.o.map(o => [o[0], o[1]]) };
writeFileSync(new URL("../api/_produtos.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(Object.keys(out).length + " produtos");
