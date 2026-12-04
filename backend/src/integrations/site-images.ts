import sharp from "sharp";
import type {SiteIdentity} from "../site-identity.js";
import type {SiteAsset,SiteImage} from "../site-assets.js";
import {imageSiteUsage,type SiteGenerationUsage} from "../site-usage.js";

export const SITE_IMAGE_MODEL="gpt-image-2.6-flare";
export async function generateSiteImages(identity:SiteIdentity,key:string,record:(usage:SiteGenerationUsage)=>Promise<void>){
 const assets:SiteAsset[]=[],images:SiteImage[]=[];
 for(const role of ["hero","detail"] as const){
  const size=role==="hero"?(identity.hero_orientation==="landscape"?"1536x1024":"1024x1536"):"1024x1024";
  const prompt=`Professional commercial editorial photograph for a unique local business website. Art direction: ${identity.concept}. Photographic style: ${identity.image_style}. Color palette: ${JSON.stringify(identity.palette)}. Shot brief: ${role==="hero"?identity.hero_prompt:identity.detail_prompt}. Create a visually rich, refined photographic composition with natural materials, believable light, and careful framing. No text, no letters, no logos, no watermark, no collage. This is illustrative imagery, not a photograph of the actual business, its owner, staff, premises or treatment results. Do not recreate a named real person. No needles or before/after comparisons.`;
  const response=await fetch("https://api.openai.com/v1/images/generations",{method:"POST",headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},signal:AbortSignal.timeout(240000),body:JSON.stringify({model:SITE_IMAGE_MODEL,prompt,n:1,size,quality:"medium",complexity:"medium",output_format:"webp",output_compression:78})});
  if(!response.ok)throw new Error(`Não foi possível gerar a imagem ${role==="hero"?"principal":"de apoio"} (OpenAI HTTP ${response.status}); o consumo anterior foi preservado`);
  const body=await response.json() as Record<string,unknown>&{data?:Array<{b64_json?:string}>};
  await record(imageSiteUsage(body,SITE_IMAGE_MODEL));
  const encoded=body.data?.[0]?.b64_json;
  if(!encoded||encoded.length>24*1024*1024)throw new Error("A geração de imagem não retornou um arquivo utilizável; consumo preservado");
  let result;
  try{result=await sharp(Buffer.from(encoded,"base64"),{limitInputPixels:20_000_000}).rotate().resize({width:role==="hero"?1200:800,withoutEnlargement:true}).webp({quality:78}).toBuffer({resolveWithObject:true});}catch{throw new Error("A imagem gerada não pôde ser preparada; consumo preservado");}
  if(result.data.length>400*1024)throw new Error("A imagem gerada excede o orçamento de tamanho; consumo preservado");
  const src=`assets/${role}.webp`;assets.push({file:src,data:result.data});images.push({role,src,width:result.info.width,height:result.info.height,alt:role==="hero"?"Composição editorial ilustrativa gerada por IA para este site":"Imagem de apoio ilustrativa gerada por IA para este site",source:"generated",model:SITE_IMAGE_MODEL});
 }
 return {assets,images};
}
