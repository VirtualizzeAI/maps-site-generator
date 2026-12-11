import {parse,parseFragment,serialize} from "parse5";
import {documentElements} from "../site-document.js";
import type {LabArtifact} from "./types.js";
import {randomBytes} from "node:crypto";
import {siteMotionMarkup} from "../site-motion.js";

export function labPreview(artifact:LabArtifact){
 const doc=parse(artifact.html),nodes=documentElements(doc),head=nodes.find(n=>n.tagName==="head")!;
 const assets=new Map(artifact.assets.map(asset=>{
  if(!/^assets\/[a-z0-9.-]+\.(?:webp|woff2)$/i.test(asset.file))return [asset.file,""];
  const mime=asset.file.endsWith(".woff2")?"font/woff2":"image/webp";
  return [asset.file,`data:${mime};base64,${asset.data}`];
 }));
 for(const node of nodes){
  if(["script","base","iframe","object","embed","link"].includes(node.tagName)||node.tagName==="meta"&&node.attrs.some(a=>a.name==="http-equiv")||node.tagName==="style"&&node.attrs.some(a=>a.name==="data-site-motion")){
   if(node.parentNode)node.parentNode.childNodes=node.parentNode.childNodes.filter(n=>n!==node);continue;
  }
  node.attrs=node.attrs.filter(a=>!((a.name==="href"||a.name==="xlink:href")&&!a.value.startsWith("#"))&&!a.name.startsWith("on")&&a.name!=="srcset"&&a.name!=="action"&&a.name!=="formaction"&&a.name!=="target");
  for(const attribute of node.attrs){
   if(attribute.name==="src")attribute.value=assets.get(attribute.value)||"";
   if(node.tagName==="a"&&attribute.name==="href"&&attribute.value.startsWith("#"))attribute.value=`about:srcdoc${attribute.value}`;
   if(attribute.name==="style")attribute.value=inlineFonts(attribute.value,assets);
  }
  if(node.tagName==="style")for(const child of node.childNodes)if("value" in child)child.value=inlineFonts(child.value,assets);
 }
 const nonce=randomBytes(24).toString("base64");
 const policy=`default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'`;
 const fragment=parseFragment(`<meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="robots" content="noindex,nofollow">`);
 for(const node of [...fragment.childNodes].reverse()){node.parentNode=head;head.childNodes.unshift(node);}
 const body=nodes.find(n=>n.tagName==="body")!;
 // All supplied scripts were removed above, including any previous engine copy.
 // Only this immutable runtime receives the fresh CSP nonce; never allow same-origin in the iframe.
 for(const node of parseFragment(siteMotionMarkup(nonce)).childNodes){node.parentNode=body;body.childNodes.push(node);}
 return serialize(doc);
}
function inlineFonts(css:string,assets:Map<string,string>){return css.replace(/url\(\s*["']?([^\s"')]+)["']?\s*\)/gi,(_match,path:string)=>`url("${assets.get(path)||""}")`);}
