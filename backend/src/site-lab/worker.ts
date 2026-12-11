import {store} from "../store.js";
import {generateSiteDraft} from "../integrations/site.js";
import {labRepository} from "./repository.js";
import type {LabTest} from "./types.js";
import type {SiteGenerationUsage} from "../site-usage.js";

const safeFailure=(error:unknown)=>{
 const message=error instanceof Error?error.message:"";
 if(/OpenAI HTTP \d+|OpenAI retornou \d+/.test(message))return "O provedor de IA não concluiu esta etapa. O consumo registrado foi preservado; tente um novo teste quando desejar.";
 if(/HTML|fotografias|imagem|briefing|identidade visual|estrutura comercial|asset|site não|site precisa/i.test(message))return "O gerador não concluiu a prévia com os requisitos necessários. O consumo registrado foi preservado. Revise o prompt e gere um novo teste.";
 return "Não foi possível concluir este teste. O consumo registrado foi preservado. Tente novamente criando outro teste.";
};
function stage(usage:SiteGenerationUsage){const steps=usage.steps||[];if(usage.source==="mock"||steps.some(s=>s.kind==="html"))return "Finalizando prévia";const images=steps.filter(s=>s.kind==="image").length;return images>=2?"Montando o site":images===1?"Gerando imagem de apoio":"Gerando imagem principal";}
export function createLabWorker(repository=labRepository,generate=generateSiteDraft){
 let busy=false;
 let pendingFailure:{test:LabTest;message:string;usage?:SiteGenerationUsage}|null=null;
 return {async runNext(){
  if(busy)return false;busy=true;let test:LabTest|undefined;
  try{
   if(pendingFailure){const pending=pendingFailure;if(pending.usage)await repository.usage(pending.test,pending.usage,"Falha na geração");await repository.fail(pending.test,pending.message);pendingFailure=null;return true;}
   test=await repository.claim();if(!test)return false;
   let latestUsage:SiteGenerationUsage|undefined;
   try{
    const integration=store.snapshot().integrations.find(i=>i.organization_id===test!.organization_id);
    if(!integration)throw new Error("Integração indisponível");
    const candidate={name:test.name,category:test.niche,city:test.city,address:null,phone:null,other_phones:[],email:null,website:null,maps_url:null,social_links:[],source_id:null,raw_data:{site_lab:true}};
    const draft=await generate(candidate,{...integration,openai_model:test.model,site_generation_prompt:test.prompt},async usage=>{latestUsage=usage;await repository.usage(test!,usage,stage(usage));},await repository.recent(test.organization_id),(instructions,input)=>repository.prompt(test!,instructions,input));
    await repository.complete(test,{html:draft.html,assets:draft.assets.filter(a=>/\.(?:webp|woff2)$/i.test(a.file)).map(a=>({file:a.file,data:a.data.toString("base64")}))});
   }catch(error){const message=safeFailure(error);try{await repository.fail(test,message);}catch(persistenceError){pendingFailure={test,message,usage:latestUsage};throw persistenceError;}}
   return true;
  }finally{busy=false;}
 }};
}
export async function startSiteLabWorker(){
 await labRepository.recoverInterrupted();const worker=createLabWorker();
 const tick=()=>{void worker.runNext().catch(()=>console.error("Falha no processamento do laboratório de sites"));};
 const timer=setInterval(tick,2000);timer.unref();tick();
}
