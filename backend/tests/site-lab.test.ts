import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import Fastify from "fastify";
import {z} from "zod";
import {parse} from "parse5";
import {identityResponse,imageResponse,generatedHtml} from "./fixtures/site-generator.js";
const state=vi.hoisted(()=>({tests:[] as Record<string,unknown>[],db:{users:[],memberships:[],integrations:[]} as Record<string,unknown>,repository:{create:vi.fn(),list:vi.fn(),get:vi.fn(),artifact:vi.fn()}}));
vi.mock("../src/store.js",()=>({store:{snapshot:()=>state.db,reload:async()=>{}}}));
vi.mock("../src/supabase.js",()=>({authClient:()=>({auth:{getClaims:async(token:string)=>["admin","operator","viewer","foreign"].includes(token)?{data:{claims:{sub:token}},error:null}:{data:null,error:new Error("invalid")}}})}));
vi.mock("../src/site-lab/repository.js",()=>({labRepository:state.repository}));
import {registerSiteLabRoutes} from "../src/site-lab/routes.js";
import {labPreview} from "../src/site-lab/preview.js";
import {createLabWorker} from "../src/site-lab/worker.js";
import {generateSiteDraft} from "../src/integrations/site.js";
import {config} from "../src/config.js";
import {documentElements} from "../src/site-document.js";
import {siteUsage} from "../src/site-usage.js";
import type {LabTest} from "../src/site-lab/types.js";
import type {IntegrationSettings,SearchCandidate} from "../src/types.js";
const org="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222",testId="33333333-3333-4333-8333-333333333333";
const input={organization_id:org,request_id:"44444444-4444-4444-8444-444444444444",name:"Aurora Fictícia",niche:"Estética",city:"Mossoró",model:"gpt-6.2-sol",prompt:"Crie um site profissional com identidade própria e imagens pertinentes."};
const test=()=>({...input,id:testId,created_by:"operator",status:"queued",stage:"Aguardando geração",usage:null,engine_version:4,created_at:new Date().toISOString()}) as LabTest;
let app:ReturnType<typeof Fastify>;const originalMode=config.mode;
beforeEach(()=>{vi.clearAllMocks();state.tests=[];state.db={users:["admin","operator","viewer","foreign"].map(id=>({id,active:true})),memberships:["admin","operator","viewer"].map(role=>({user_id:role,organization_id:org,role})).concat([{user_id:"foreign",organization_id:other,role:"admin"}]),integrations:[{organization_id:org,openai_model:"original-model",site_generation_prompt:"Prompt oficial não deve mudar",openai_api_key:"fixture",vercel_token:"do-not-use"}]};state.repository.create.mockImplementation(async(p,user)=>{const row={...test(),...p,created_by:user};state.tests.push(row);return row;});state.repository.get.mockImplementation(async()=>state.tests[0]);state.repository.list.mockResolvedValue({items:[],total:0});state.repository.artifact.mockResolvedValue({html:generatedHtml,assets:[]});app=Fastify();app.setErrorHandler((error,_r,reply)=>reply.status(error instanceof z.ZodError?422:(error as {statusCode?:number}).statusCode||500).send({detail:error.message}));registerSiteLabRoutes(app);});
afterEach(async()=>{config.mode=originalMode;vi.unstubAllGlobals();await app.close();});
const headers=(role:string)=>({authorization:`Bearer ${role}`});
describe("laboratório autenticado",()=>{
 it("cria apenas um registro do laboratório com autor e prompt em snapshot",async()=>{const response=await app.inject({method:"POST",url:"/api/v1/site-lab/tests",headers:headers("operator"),payload:input});expect(response.statusCode).toBe(200);expect(response.json()).toMatchObject({...input,created_by:"operator",status:"queued"});expect(state.repository.create).toHaveBeenCalledWith(input,"operator");});
 it("exige autenticação e função de criação na organização",async()=>{expect((await app.inject({method:"POST",url:"/api/v1/site-lab/tests",payload:input})).statusCode).toBe(401);for(const role of ["viewer","foreign"])expect((await app.inject({method:"POST",url:"/api/v1/site-lab/tests",headers:headers(role),payload:input})).statusCode).toBe(403);expect(state.repository.create).not.toHaveBeenCalled();});
 it("valida entradas e recusa campos operacionais, modelos vazios e prompts excessivos",async()=>{for(const payload of [{...input,prompt:"curto"},{...input,name:""},{...input,model:""},{...input,prompt:"x".repeat(20001)},{...input,send_message:true}])expect((await app.inject({method:"POST",url:"/api/v1/site-lab/tests",headers:headers("admin"),payload})).statusCode).toBe(422);expect(state.repository.create).not.toHaveBeenCalled();});
 it("visualizador consulta lista/auditoria/prévia; outra organização não obtém os arquivos",async()=>{state.tests=[{...test(),status:"completed"}];expect((await app.inject({url:`/api/v1/site-lab/tests?organization_id=${org}`,headers:headers("viewer")})).statusCode).toBe(200);expect((await app.inject({url:`/api/v1/site-lab/tests/${testId}`,headers:headers("viewer")})).json().prompt).toBe(input.prompt);const preview=await app.inject({url:`/api/v1/site-lab/tests/${testId}/preview`,headers:headers("viewer")});expect(preview.statusCode).toBe(200);expect(preview.headers["cache-control"]).toContain("no-store");state.repository.artifact.mockClear();expect((await app.inject({url:`/api/v1/site-lab/tests/${testId}/preview`,headers:headers("foreign")})).statusCode).toBe(403);expect(state.repository.artifact).not.toHaveBeenCalled();});
 it("não retorna prévia antes da conclusão nem aceita IDs inválidos",async()=>{state.tests=[test()];expect((await app.inject({url:`/api/v1/site-lab/tests/${testId}/preview`,headers:headers("viewer")})).statusCode).toBe(409);expect((await app.inject({url:"/api/v1/site-lab/tests/invalid",headers:headers("viewer")})).statusCode).toBe(422);});
});
describe("prévia privada isolada",()=>{
 it("incorpora assets e bloqueia scripts, links externos, frames, eventos e redirecionamentos",()=>{
  const html='<html><head><meta http-equiv="refresh" content="0;url=https://outside.example"><style>@font-face{font-family:Test;src:url(assets/font.woff2)}</style></head><body onload="steal()"><script>parent.localStorage.getItem("token")</script><iframe src="https://outside.example"></iframe><a href="https://wa.me/123" target="_top">Contato</a><a href="#section">Seção</a><img src="assets/hero.webp" onerror="steal()"></body></html>';
  const result=labPreview({html,assets:[{file:"assets/hero.webp",data:"aGVybw=="},{file:"assets/font.woff2",data:"Zm9udA=="}]});const nodes=documentElements(parse(result));expect(result).toContain("data:image/webp;base64,aGVybw==");expect(result).toContain("data:font/woff2;base64,Zm9udA==");expect(result).toContain("script-src 'nonce-");expect(result).toContain("connect-src 'none'");expect(nodes.filter(n=>n.tagName==="script")).toHaveLength(1);expect(nodes.find(n=>n.tagName==="script")!.attrs.some(a=>a.name==="nonce")).toBe(true);expect(nodes.some(n=>n.tagName==="iframe")).toBe(false);expect(result).not.toContain("parent.localStorage");expect(result).not.toContain("outside.example");expect(result).not.toContain("onload");expect(result).not.toContain("onerror");expect(result).not.toContain("wa.me");expect(result).toContain('href="about:srcdoc#section"');
 });
});
describe("geração e worker do laboratório",()=>{
 it("gera rascunho real sem arquivos públicos, Vercel, busca ou WhatsApp",async()=>{
  config.mode="real";const fetcher=vi.fn<typeof fetch>().mockImplementation(async(url,options)=>{if(url==="https://api.openai.com/v1/images/generations")return imageResponse();if(url==="https://api.openai.com/v1/responses")return JSON.parse(String(options?.body)).text?.format?identityResponse():new Response(JSON.stringify({status:"completed",output_text:generatedHtml,usage:{input_tokens:100,output_tokens:200}}));throw Error("Integração proibida no laboratório");});vi.stubGlobal("fetch",fetcher);
  const candidate={name:input.name,city:input.city,category:input.niche,address:null,phone:null,other_phones:[],email:null,website:null,maps_url:null,social_links:[],source_id:null,raw_data:{}} as SearchCandidate;const record=vi.fn(async()=>{}),prompt=vi.fn(async()=>{});const draft=await generateSiteDraft(candidate,{openai_api_key:"fixture",openai_model:input.model,site_generation_prompt:input.prompt} as IntegrationSettings,record,[],prompt);
  expect(fetcher).toHaveBeenCalledTimes(4);expect(draft.assets.some(a=>a.file==="assets/hero.webp")).toBe(true);expect(draft.html).toContain("application/ld+json");expect(record.mock.calls.at(-1)![0]).toMatchObject({estimated_cost_usd:0.0654});expect(prompt).toHaveBeenCalledWith(expect.stringContaining(input.prompt),expect.stringContaining(input.name));
 });
 it("usa o modelo e prompt do teste sem alterar integrações e salva snapshots antes do resultado",async()=>{
  const row=test(),usage=siteUsage({usage:{input_tokens:100,output_tokens:100}},input.model);const repo={claim:vi.fn().mockResolvedValueOnce(row),recent:vi.fn().mockResolvedValue([]),usage:vi.fn(),prompt:vi.fn(),complete:vi.fn(),fail:vi.fn()};
  const generate=vi.fn(async(_c,_i,onUsage,_r,onPrompt)=>{await onUsage(usage);await onPrompt("instruções finais","dados fictícios");return {html:generatedHtml,assets:[]};});const worker=createLabWorker(repo as never,generate as never);expect(await worker.runNext()).toBe(true);expect(generate.mock.calls[0]![1]).toMatchObject({openai_model:input.model,site_generation_prompt:input.prompt});expect((state.db.integrations as IntegrationSettings[])[0]!.openai_model).toBe("original-model");expect(repo.usage.mock.invocationCallOrder[0]).toBeLessThan(repo.complete.mock.invocationCallOrder[0]!);expect(repo.prompt).toHaveBeenCalledWith(row,"instruções finais","dados fictícios");expect(repo.fail).not.toHaveBeenCalled();
 });
 it("impede concorrência e não repete IA depois de falha; tenta somente persistir a falha pendente",async()=>{
  let resolve:()=>void=()=>{};const wait=new Promise<void>(r=>{resolve=r;});const row=test(),repo={claim:vi.fn().mockResolvedValue(row),recent:vi.fn().mockResolvedValue([]),usage:vi.fn(),prompt:vi.fn(),complete:vi.fn(),fail:vi.fn().mockRejectedValueOnce(Error("DB unavailable")).mockResolvedValue(undefined)};
  const generate=vi.fn(async()=>{await wait;throw Error("OpenAI retornou 520 secret-not-for-client");});const worker=createLabWorker(repo as never,generate as never),first=worker.runNext();expect(await worker.runNext()).toBe(false);resolve();await expect(first).rejects.toThrow("DB unavailable");expect(await worker.runNext()).toBe(true);expect(generate).toHaveBeenCalledOnce();expect(repo.fail.mock.calls.at(-1)![1]).not.toContain("secret-not-for-client");expect(repo.fail.mock.calls.at(-1)![1]).toContain("consumo registrado");
 });
});
