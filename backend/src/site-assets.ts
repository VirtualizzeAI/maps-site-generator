import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {siteDesignBrief} from "./site-design.js";
import type {SiteIdentity} from "./site-identity.js";
import type {SearchCandidate} from "./types.js";
const directory=fileURLToPath(new URL("../assets/site/fonts/",import.meta.url));
const fonts={"cormorant-garamond":{family:"Cormorant Garamond",weight:"400 600"},"dm-serif-display":{family:"DM Serif Display",weight:"400"},"manrope":{family:"Manrope",weight:"400 700"}} as const;
export type SiteAsset={file:string;data:Buffer};
export type SiteImage={role:"hero"|"detail";src:string;width:number;height:number;alt:string;source:"generated";model:string};
export type SiteCreative={identity:SiteIdentity;images:SiteImage[]};
export function siteAssetManifest(candidate:SearchCandidate,creative?:SiteCreative){
 const pair=creative?.identity.font_pair||siteDesignBrief(candidate).typography.id;
 const ids:(keyof typeof fonts)[]=pair==="cormorant-manrope"?["cormorant-garamond","manrope"]:pair==="dmserif-manrope"?["dm-serif-display","manrope"]:["manrope"];
 return {images:creative?.images||[],fonts:ids.map(id=>({id,...fonts[id],src:`assets/${id}.woff2`}))};
}
export async function loadSiteAssets(candidate:SearchCandidate,creative?:SiteCreative):Promise<SiteAsset[]>{
 const assets:SiteAsset[]=[];
 for(const font of siteAssetManifest(candidate,creative).fonts){assets.push({file:font.src,data:await readFile(`${directory}${font.id}.woff2`)});assets.push({file:`assets/${font.id}-OFL.txt`,data:await readFile(`${directory}${font.id}-OFL.txt`)});}
 return assets;
}
export function siteFontStyles(candidate:SearchCandidate,creative?:SiteCreative){return siteAssetManifest(candidate,creative).fonts.map(f=>`@font-face{font-family:'${f.family}';font-style:normal;font-weight:${f.weight};font-display:swap;src:url('${f.src}') format('woff2')}`).join("");}
