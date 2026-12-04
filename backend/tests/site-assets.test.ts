import {afterEach,describe,expect,it,vi} from "vitest";
import {readFile,rm} from "node:fs/promises";
import path from "node:path";
import {loadSiteAssets,siteAssetManifest,type SiteCreative} from "../src/site-assets.js";
import {generateSiteIdentity} from "../src/site-identity.js";
import {recentSiteDesigns} from "../src/site-design.js";
import {generateSiteImages} from "../src/integrations/site-images.js";
import {prepareSiteDocument} from "../src/site-document.js";
import {imageSiteUsage,combineSiteUsage,siteUsage} from "../src/site-usage.js";
import {createSite} from "../src/integrations/site.js";
import {config,sitesDir} from "../src/config.js";
import {identity,identityResponse,imageResponse,generatedHtml,fixtureImage} from "./fixtures/site-generator.js";
import type {SearchCandidate,IntegrationSettings} from "../src/types.js";
const company:SearchCandidate={name:"Clínica Aurora",city:"Recife",category:"Estética feminina",address:"Rua Exemplo, 10",phone:"5581999990000",other_phones:[],email:null,website:null,maps_url:null,social_links:[],source_id:null,raw_data:{}};
const creative:SiteCreative={identity:{...identity,font_pair:"cormorant-manrope",hero_orientation:"landscape",version:4,seed:"fixture"},images:[{role:"hero",src:"assets/hero.webp",width:800,height:800,alt:"Ilustração",source:"generated",model:"gpt-image-2.6-flare"},{role:"detail",src:"assets/detail.webp",width:800,height:800,alt:"Ilustração",source:"generated",model:"gpt-image-2.6-flare"}]};
const settings={openai_api_key:"fixture",openai_model:"gpt-6.2-sol",vercel_token:"fixture"} as IntegrationSettings;
const mode=config.mode;
afterEach(()=>{config.mode=mode;vi.unstubAllGlobals();});
describe("geração autônoma de identidade e imagens",()=>{
 it("gera briefing individual por chamada, sem escolher template ou reaproveitar uma identidade fixa",async()=>{
  const fetcher=vi.fn().mockResolvedValueOnce(identityResponse()).mockResolvedValueOnce(new Response(JSON.stringify({status:"completed",output_text:JSON.stringify({...identity,layout:identity.layout+"Detalhamento de composição e espaçamentos. ".repeat(50),palette:{...identity.palette,ink:"#123"},concept:"Uma segunda direção visual baseada em outro posicionamento da marca.",headline:"Uma nova forma de cuidar"})})));
  vi.stubGlobal("fetch",fetcher);const record=vi.fn(async()=>{});
  const a=await generateSiteIdentity(company,"gpt-6.2-sol","fixture","Preferir cores suaves",record),b=await generateSiteIdentity({...company,name:"Clínica B"},"gpt-6.2-sol","fixture",undefined,record,[a]);
  expect(a.concept).not.toBe(b.concept);expect(a.seed).not.toBe(b.seed);expect(b.layout.length).toBeGreaterThan(1600);expect(b.palette.ink).toBe("#112233");
  expect(JSON.parse(fetcher.mock.calls[0]![1]!.body).input).toContain("Preferir cores suaves");expect(record).toHaveBeenCalledTimes(2);
  const context=JSON.parse(JSON.parse(fetcher.mock.calls[1]![1]!.body).input);expect(context.identidades_recentes_a_evitar).toEqual([a]);expect(context.restricao_criativa).toBeTruthy();
 });
 it("usa somente as cinco identidades mais recentes da organização sem incluir o próprio registro",()=>{
  const links=Array.from({length:13},(_,i)=>({id:String(i),organization_id:i%2?"outra":"org",updated_at:new Date(2026,0,i+1).toISOString(),site_generation_usage:{...siteUsage({},"gpt-6.2-sol"),design:{...creative.identity,concept:String(i)}}}));
  expect(recentSiteDesigns(links,"org","10").map(d=>"concept" in d?d.concept:"")).toEqual(["12","8","6","4","2"]);expect(links[0]!.id).toBe("0");
 });
 it("prepara duas fotografias próprias, comprime WebP e registra uso antes da preparação",async()=>{
  const fetcher=vi.fn().mockImplementation(()=>imageResponse());vi.stubGlobal("fetch",fetcher);const record=vi.fn(async()=>{});
  const result=await generateSiteImages(creative.identity,"fixture",record);
  expect(result.images.map(i=>i.role)).toEqual(["hero","detail"]);
  for(const asset of result.assets){expect(asset.data.toString("ascii",8,12)).toBe("WEBP");expect(asset.data.length).toBeLessThan(400*1024);}
  expect(record).toHaveBeenCalledTimes(2);
  const prompts=fetcher.mock.calls.map(c=>JSON.parse(c[1].body).prompt);expect(prompts[0]).not.toBe(prompts[1]);expect(prompts[0]).toContain(identity.concept);
 });
 it("registra imagem cobrada mesmo se os bytes forem inválidos, sem repetição automática",async()=>{
  const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({data:[{b64_json:"invalid"}],usage:{input_tokens:10,input_tokens_details:{text_tokens:10,image_tokens:0},output_tokens:100}})));vi.stubGlobal("fetch",fetcher);const record=vi.fn(async()=>{});
  await expect(generateSiteImages(creative.identity,"fixture",record)).rejects.toThrow("preparada");expect(record).toHaveBeenCalledWith(expect.objectContaining({estimated_cost_usd:0.00305}));expect(fetcher).toHaveBeenCalledOnce();
 });
 it("soma direção, imagens e HTML com tarifas próprias e mantém dados parciais sem inventar preços",()=>{
  const image=imageSiteUsage({usage:{input_tokens:100,input_tokens_details:{text_tokens:100,image_tokens:0},output_tokens:1000}},"gpt-image-2.6-flare");expect(image.estimated_cost_usd).toBe(0.0305);
  const text=siteUsage({usage:{input_tokens:100,output_tokens:100}},"gpt-6.2-sol");
  const total=combineSiteUsage([{kind:"identity",usage:text},{kind:"image",usage:image},{kind:"html",usage:text}],"gpt-6.2-sol");expect(total.estimated_cost_usd).toBe(0.0329);expect(total.total_tokens).toBe(1500);
  expect(imageSiteUsage({usage:{input_tokens:100,output_tokens:1000}},"gpt-image-2.6-flare").estimated_cost_usd).toBeNull();
 });
 it("embala fontes e licenças locais sem depender de Google Fonts no navegador",async()=>{
  const fonts=await loadSiteAssets(company,creative);expect(siteAssetManifest(company,creative).fonts).toHaveLength(2);
  for(const asset of fonts)if(asset.file.endsWith("woff2"))expect(asset.data.toString("ascii",0,4)).toBe("wOF2");
  expect(fonts.some(f=>f.file.endsWith("OFL.txt"))).toBe(true);
 });
 it("recusa fotografia omitida, uso não identificado e assets inexistentes",()=>{
  const validate=(html:string)=>prepareSiteDocument(html,company,{validateDesign:true,creative});expect(validate(generatedHtml)).toContain("@font-face");
  for(const html of [generatedHtml.replace(/<img[^>]*>/g,""),generatedHtml.replace("Imagens ilustrativas geradas por IA","Nossa equipe"),generatedHtml.replace('<h2>Localização</h2>',""),generatedHtml.replace('src="assets/hero.webp"','src="https://unknown.example/photo.jpg"'),generatedHtml.replace('width="800"','width="NaN"'),generatedHtml.replace('</head>','<style>body{background:url(https://unknown.example/bg.jpg)}</style></head>')])expect(()=>validate(html)).toThrow();
 });
 it("executa o fluxo completo, envia imagens/fontes em base64 e preserva custo antes da publicação",async()=>{
  config.mode="real";
  const fetcher=vi.fn<typeof fetch>().mockImplementation(async(url,options)=>{
   if(url==="https://api.openai.com/v1/images/generations")return imageResponse();
   if(url==="https://api.openai.com/v1/responses")return JSON.parse(String(options?.body)).text?.format?identityResponse():new Response(JSON.stringify({status:"completed",usage:{input_tokens:100,output_tokens:200},output_text:generatedHtml}));
   if(url==="https://api.vercel.com/v13/deployments")return new Response(JSON.stringify({id:"fixture",projectId:"fixture",readyState:"READY",alias:["fixture.vercel.app"]}));
   if(String(url).startsWith("https://api.vercel.com/v9/projects/"))return new Response("{}");
   if(url==="https://fixture.vercel.app")return new Response("Site público");throw new Error("Destino inesperado");
  });vi.stubGlobal("fetch",fetcher);const recorded=vi.fn(async()=>{});const site=await createSite(company,settings,recorded);
  try{
   const body=JSON.parse(String(fetcher.mock.calls[4]![1]!.body));
   expect(body.files.some((f:{file:string;encoding?:string})=>f.file==="assets/hero.webp"&&f.encoding==="base64")).toBe(true);
   for(const sent of body.files.filter((f:{file:string})=>f.file.startsWith("assets/")))expect(Buffer.from(sent.data,"base64")).toEqual(await readFile(path.join(sitesDir,site.slug,sent.file)));
   const saved=recorded.mock.calls.at(-1)![0] as unknown as ReturnType<typeof combineSiteUsage>;expect(saved.steps).toHaveLength(4);expect(saved.estimated_cost_usd).toBe(0.0654);expect(saved.design).toMatchObject({version:4});expect(saved.images).toHaveLength(2);
   expect(recorded.mock.invocationCallOrder.at(-1)!).toBeLessThan(fetcher.mock.invocationCallOrder[4]!);expect(fetcher).toHaveBeenCalledTimes(7);
  }finally{await rm(path.join(sitesDir,site.slug),{recursive:true,force:true});}
 });
 it("uma falha de imagem mantém o custo e briefing já pagos sem publicar ou enviar",async()=>{
  config.mode="real";const fetcher=vi.fn().mockResolvedValueOnce(identityResponse()).mockResolvedValueOnce(new Response("{}",{status:403}));vi.stubGlobal("fetch",fetcher);const recorded=vi.fn(async()=>{});
  await expect(createSite(company,settings,recorded)).rejects.toThrow("HTTP 403");expect(fetcher).toHaveBeenCalledTimes(2);expect(recorded.mock.calls.at(-1)![0]).toMatchObject({estimated_cost_usd:0.0022,design:{version:4}});
 });
});
