import {createHash} from "node:crypto";
import {normalizeText} from "./normalization.js";
import type {SearchCandidate} from "./types.js";
const layouts=[
 {id:"editorial",direction:"Editorial: manchete tipográfica à esquerda, contexto à direita, divisórias finas e seções com ritmos diferentes. Evite grade de cartões repetidos."},
 {id:"poster",direction:"Cartaz: tipografia expressiva, composição vertical, faixa de contato integrada, serviços numerados. Não use hero dividido com três cartões abaixo."},
 {id:"gallery",direction:"Galeria: blocos visuais autorais SVG/CSS em proporções variadas, legendas editoriais e introdução compacta. Serviços como percurso visual, não grade uniforme."},
 {id:"journal",direction:"Revista: masthead, título serifado, margens amplas, índice de serviços e contato em box editorial. Fundo claro com contraste tipográfico."},
 {id:"studio",direction:"Estúdio: hero assimétrico, grafismo geométrico grande, serviços em linhas horizontais, navegação curta. Alterne densidade e respiro, sem cards flutuantes."},
 {id:"guide",direction:"Guia local: abertura com pergunta específica do segmento, explicação direta, painéis alternados e localização destacada. Evite slogan genérico."},
 {id:"catalog",direction:"Catálogo: nome e contato no topo, serviços em índice visual de linhas, detalhe contextual e CTA final. Não invente preços ou catálogo factual."},
 {id:"canvas",direction:"Canvas: hero em moldura, ilustração vetorial temática autoral, título assimétrico e seções intercaladas com bandas de cor. Evite a estrutura de agência SaaS."},
];
const palettes=[
 {id:"ink-coral",background:"#fff9f4",ink:"#202632",accent:"#a33323",surface:"#f4e4d7"},
 {id:"forest-cream",background:"#f7f6ed",ink:"#173a30",accent:"#8a420f",surface:"#e4e8d5"},
 {id:"cobalt-paper",background:"#f6f8fc",ink:"#182540",accent:"#2452b8",surface:"#e3eaf7"},
 {id:"plum-linen",background:"#fcf7f4",ink:"#39263d",accent:"#8e386b",surface:"#eee2e7"},
 {id:"charcoal-lime",background:"#171c1b",ink:"#f3f6ec",accent:"#c6e879",surface:"#27312c"},
 {id:"navy-ice",background:"#101f33",ink:"#f0f7fb",accent:"#8dd8dc",surface:"#20364b"},
 {id:"terra-sand",background:"#fbf3e7",ink:"#392f28",accent:"#9b432c",surface:"#eed9c2"},
 {id:"graphite-rose",background:"#faf7f9",ink:"#29252e",accent:"#a33359",surface:"#f0e1e7"},
];
const typography=[
 {id:"humanist",headings:'"Trebuchet MS", Verdana, sans-serif',body:'system-ui, -apple-system, "Segoe UI", sans-serif'},
 {id:"literary",headings:'Georgia, "Times New Roman", serif',body:'system-ui, -apple-system, "Segoe UI", sans-serif'},
 {id:"geometric",headings:'"Arial Black", "Helvetica Neue", sans-serif',body:'Arial, Helvetica, sans-serif'},
 {id:"classic",headings:'"Palatino Linotype", Palatino, Georgia, serif',body:'Verdana, Geneva, sans-serif'},
];
export function siteDesignBrief(candidate:SearchCandidate){
 const hash=createHash("sha256").update([candidate.name,candidate.city,candidate.category,candidate.address||""].map(normalizeText).join("|")).digest();
 return {version:2 as const,seed:hash.toString("hex").slice(0,12),layout:layouts[hash[0]!%layouts.length]!,palette:palettes[hash[1]!%palettes.length]!,typography:typography[hash[2]!%typography.length]!,
  content_direction:hash[3]!%2?"Abra com uma necessidade concreta do público local e explique a oferta sem prometer resultados.":"Abra com nome e especialidade do negócio de forma direta; dê contexto local e uma ação clara.",
  illustration:hash[4]!%2?"Composição abstrata autoral de linhas e planos em SVG/CSS, pertinente ao segmento.":"Grafismo tipográfico ou geométrico autoral com textura leve em CSS; não simule fotografia da equipe."};
}
