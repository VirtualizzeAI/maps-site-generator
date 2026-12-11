import {parse,parseFragment,serialize,type DefaultTreeAdapterMap} from "parse5";
import {normalizePhone} from "./normalization.js";
import type {SearchCandidate} from "./types.js";
import {siteAssetManifest,siteFontStyles,type SiteCreative} from "./site-assets.js";
import {siteMotionMarkup,SITE_MOTION_SCRIPT} from "./site-motion.js";
type Node=DefaultTreeAdapterMap["node"];
type Element=DefaultTreeAdapterMap["element"];
const attr=(node:Element,name:string)=>node.attrs.find(a=>a.name===name)?.value||"";
const text=(node:Node):string=>"value" in node?node.value:"childNodes" in node?node.childNodes.map(text).join(""):"";
const element=(node:Node):node is Element=>"tagName" in node;
const escape=(value:string)=>value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function documentElements(node:Node):Element[]{return [...(element(node)?[node]:[]),...("childNodes" in node?node.childNodes.flatMap(documentElements):[])];}
function detach(node:Node){if("parentNode" in node&&node.parentNode)node.parentNode.childNodes=node.parentNode.childNodes.filter(n=>n!==node);}
function safeUrl(value:string|null|undefined){try{const u=new URL(value||"");return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.toString():null;}catch{return null;}}
export function prepareSiteDocument(html:string,candidate:SearchCandidate,options:{validateDesign?:boolean;creative?:SiteCreative}={}){
 if(!/<html\b/i.test(html)||!/<\/html\s*>/i.test(html)||!/<\/body\s*>/i.test(html))throw new Error("A IA não retornou um documento HTML completo");
 if(Buffer.byteLength(html)>180*1024)throw new Error("O HTML excede o limite de 180 KB para uma página leve");
 const doc=parse(html),nodes=documentElements(doc),root=nodes.find(n=>n.tagName==="html")!,head=nodes.find(n=>n.tagName==="head")!;
 if(nodes.filter(n=>n.tagName==="h1").length!==1||!nodes.some(n=>n.tagName==="main"))throw new Error("O site precisa de um título principal e conteúdo semântico");
 let scriptBytes=0;
 for(const node of nodes){
  if(node.tagName==="svg"&&!attr(node,"aria-label")&&!attr(node,"aria-labelledby")&&!documentElements(node).some(x=>x.tagName==="title")){
   node.attrs=node.attrs.filter(a=>a.name!=="role"&&a.name!=="aria-hidden"&&a.name!=="focusable");
   node.attrs.push({name:"aria-hidden",value:"true"},{name:"focusable",value:"false"});
  }
  if(node.tagName==="script"){
   if(attr(node,"type").toLowerCase()==="application/ld+json"){detach(node);continue;}
   if(attr(node,"src"))throw new Error("O site gerado depende de JavaScript externo; use uma página independente");
   scriptBytes+=Buffer.byteLength(text(node));
  }
  if(node.tagName==="link"&&attr(node,"rel").toLowerCase().split(/\s+/).includes("stylesheet"))throw new Error("O site gerado depende de CSS externo; use estilos embutidos");
  if(node.tagName==="style"&&/@import\b/i.test(text(node)))throw new Error("O site gerado importa estilos externos");
  if(node.tagName==="iframe")throw new Error("O site gerado contém iframe; use um link leve para o mapa");
  if(node.tagName==="base"||node.tagName==="title"||node.tagName==="link"&&/^(canonical|alternate)$/i.test(attr(node,"rel")))detach(node);
  if(node.tagName==="meta"&&(attr(node,"charset")||/^(description|viewport|robots|twitter:.*)$/i.test(attr(node,"name"))||/^og:/i.test(attr(node,"property"))))detach(node);
 }
 if(scriptBytes+(options.validateDesign?Buffer.byteLength(SITE_MOTION_SCRIPT):0)>12000)throw new Error("O JavaScript excede o limite de 12 KB");
 if(options.validateDesign)validateSiteDesign(doc,candidate,options.creative);
 root.attrs=root.attrs.filter(a=>a.name!=="lang");root.attrs.push({name:"lang",value:"pt-BR"});
 const title=`${candidate.name} | ${candidate.city}`,description=`Conheça ${candidate.name}, ${candidate.category.toLowerCase()} em ${candidate.city}. Confira as informações de localização e as formas de contato disponíveis.`;
 const sameAs=[candidate.website,...candidate.social_links].map(safeUrl).filter((u):u is string=>!!u);
 const business:Record<string,unknown>={"@context":"https://schema.org","@type":"LocalBusiness","@id":"#business",name:candidate.name,description,address:{"@type":"PostalAddress",...(candidate.address?{streetAddress:candidate.address}:{}),addressLocality:candidate.city,addressCountry:"BR"},...(candidate.phone?{telephone:normalizePhone(candidate.phone)}:{}),...(candidate.email?{email:candidate.email}:{}),...(sameAs.length?{sameAs:[...new Set(sameAs)]}:{})};
 const json=JSON.stringify(business).replace(/</g,"\\u003c");
 const metadata=`<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="/"><meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta name="twitter:card" content="summary"><script type="application/ld+json">${json}</script>`;
 const fragment=parseFragment(metadata+(options.validateDesign?`<style>${siteFontStyles(candidate,options.creative)}</style>`:""));for(const node of fragment.childNodes){node.parentNode=head;head.childNodes.push(node);}
 if(options.validateDesign){const body=nodes.find(n=>n.tagName==="body")!;for(const node of parseFragment(siteMotionMarkup()).childNodes){node.parentNode=body;body.childNodes.push(node);}}
 let result=serialize(doc);if(!/^<!doctype/i.test(result))result="<!doctype html>"+result;
 if(Buffer.byteLength(result)>180*1024)throw new Error("O documento final excede o limite de 180 KB");
 return result;
}

// Structural delivery checks complement, and cannot replace, visual review.
export function validateSiteDesign(doc:Node,candidate:SearchCandidate,creative?:SiteCreative){
 const nodes=documentElements(doc),manifest=siteAssetManifest(candidate,creative);
 const files=new Set([...manifest.images,...manifest.fonts].map(a=>a.src));
 const images=nodes.filter(n=>n.tagName==="img");
 if(!nodes.some(n=>n.tagName==="header")||!nodes.some(n=>n.tagName==="footer")||nodes.filter(n=>n.tagName==="h2").length<3)throw new Error("O site não entregou a estrutura comercial completa; revise a geração");
 if(creative?.identity.version===5){
  if(nodes.some(n=>["form","input","textarea","button"].includes(n.tagName)||n.tagName==="script"&&attr(n,"type")!=="application/ld+json"||n.attrs.some(a=>a.name.startsWith("on"))))throw new Error("O site contém controles ou scripts não previstos na experiência de navegação; consumo preservado");
  const reveals=nodes.filter(n=>["settle","slide","soft"].includes(attr(n,"data-reveal"))&&!documentElements(n).some(e=>e.tagName==="h1"));
  const scroll=nodes.some(n=>n.tagName==="img"&&["zoom","pan"].includes(attr(n,"data-scroll")));
  const hover=nodes.some(n=>attr(n,"data-hover")==="image"&&documentElements(n).some(e=>e.tagName==="img"&&!attr(e,"data-scroll")));
  const navigation=nodes.some(n=>n.attrs.some(a=>a.name==="data-nav")&&documentElements(n).some(e=>e.tagName==="a"&&/^#[^\s#]+$/.test(attr(e,"href"))&&nodes.some(t=>attr(t,"id")===attr(e,"href").slice(1))));
  if(reveals.length<3||!scroll||!hover||!navigation)throw new Error("O site não integrou a coreografia de movimento e navegação exigida; consumo preservado");
 }
 for(const image of images){
  if(!files.has(attr(image,"src"))||attr(image,"srcset")||!Number.isFinite(Number(attr(image,"width")))||!Number.isFinite(Number(attr(image,"height")))||Number(attr(image,"width"))<=0||Number(attr(image,"height"))<=0||!image.attrs.some(a=>a.name==="alt"))throw new Error("O site contém imagem não fornecida ou sem dimensões/descrição");
 }
 for(const image of manifest.images)if(!images.some(n=>attr(n,"src")===image.src))throw new Error("O site não utilizou as fotografias fornecidas na composição");
 if(manifest.images.length&&!/imagens? ilustrativas?/i.test(text(doc)))throw new Error("As fotografias de referência precisam ser identificadas como ilustrativas");
 const styles=nodes.flatMap(n=>[...(n.tagName==="style"?[text(n)]:[]),attr(n,"style")]).join("\n");
 for(const match of styles.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/gi))if(!files.has(match[1]!)&&!match[1]!.startsWith("#"))throw new Error("O site referencia um asset não fornecido");
 for(const node of nodes){
  if(node.tagName==="source"||node.tagName==="video"||node.tagName==="audio"||node.tagName==="image"||node.tagName==="object"||node.tagName==="embed")throw new Error("O site depende de mídia não fornecida");
  if(node.tagName==="link"&&attr(node,"rel").toLowerCase()==="preload"&&!files.has(attr(node,"href")))throw new Error("O site tenta carregar um asset não fornecido");
 }
}
