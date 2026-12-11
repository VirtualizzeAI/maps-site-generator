"use client";

import {useEffect,useRef,useState,type FormEvent} from "react";
import {Dialog,Tabs} from "radix-ui";
import {FlaskConical,Loader2,Monitor,Smartphone,RotateCcw,Maximize2,X} from "lucide-react";
import {apiRequest} from "@/services/api/client";
import {useActionNotification} from "@/components/action-notifications";
import {SiteUsage,type SiteGenerationUsage} from "@/components/site-generation-usage";
import {PreviewFrame} from "./preview-frame";
import {SiteModelSelector,type SiteModelOption} from "@/features/operations/site-model-selector";

type Summary={id:string;name:string;niche:string;city:string;model:string;status:"queued"|"running"|"completed"|"failed";stage:string;usage:SiteGenerationUsage|null;error_message:string|null;created_at:string;created_by_name?:string};
type Test=Summary&{prompt:string;effective_prompt:string|null;generation_input:string|null;engine_version:number;finished_at:string|null};
type History={items:Summary[];total:number;totals:{estimated_cost_usd:number;unpriced:number;active:number}};
type Settings={openai_model:string;site_generation_prompt:string;default_site_generation_prompt:string;site_model_options?:SiteModelOption[]};
const statusNames={queued:"Na fila",running:"Gerando",completed:"Concluído",failed:"Falhou"};
const money=(n:number)=>`US$ ${n.toLocaleString("pt-BR",{minimumFractionDigits:6,maximumFractionDigits:6})}`;
const date=(s:string)=>new Date(s).toLocaleString("pt-BR");
const inputClass="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-500";

export function SiteLab({org,token,settings,canCreate}:{org:string;token:string;settings:Settings|null;canCreate:boolean}){
 const notify=useActionNotification();
 const [form,setForm]=useState({name:"",niche:"",city:"",model:settings?.openai_model||"gpt-6.2-sol",prompt:settings?.site_generation_prompt||settings?.default_site_generation_prompt||""});
 const [history,setHistory]=useState<History|null>(null),[page,setPage]=useState(0),[revision,setRevision]=useState(0),[selected,setSelected]=useState("");
 const [loadedTest,setTest]=useState<Test|null>(null),[previewState,setPreview]=useState<{id:string;html:string}|null>(null),[previewFailure,setPreviewError]=useState<{id:string;message:string}|null>(null),[historyError,setHistoryError]=useState(""),[detailFailure,setDetailError]=useState<{id:string;message:string}|null>(null),[busy,setBusy]=useState(false),[width,setWidth]=useState<"desktop"|"mobile">("desktop"),[tab,setTab]=useState("preview"),[expandedId,setExpandedId]=useState("");
 const request=useRef<{body:string;id:string}|null>(null),formStart=useRef<HTMLInputElement>(null),expandButton=useRef<HTMLButtonElement>(null),announced=useRef(new Set<string>());
 const test=loadedTest?.id===selected?loadedTest:null;
 const preview=previewState?.id===selected?previewState.html:null,previewError=previewFailure?.id===selected?previewFailure.message:"",detailError=detailFailure?.id===selected?detailFailure.message:"";
 const active=!!history?.totals.active||history?.items.some(t=>t.status==="queued"||t.status==="running")||test?.status==="queued"||test?.status==="running";

 useEffect(()=>{
  let alive=true;
  const load=async()=>{try{const result=await apiRequest<History>(`/api/v1/site-lab/tests?organization_id=${encodeURIComponent(org)}&offset=${page*20}`,{},token);if(alive){setHistory(result);setHistoryError("");setSelected(current=>current||result.items[0]?.id||"");}}catch(e){if(alive)setHistoryError(e instanceof Error?e.message:"Falha ao carregar o histórico");}};
  void load();const timer=setInterval(load,3000);return()=>{alive=false;clearInterval(timer);};
 },[org,token,page,revision]);
 useEffect(()=>{
  if(!selected)return;
  let alive=true;
  const load=async()=>{try{const result=await apiRequest<Test>(`/api/v1/site-lab/tests/${encodeURIComponent(selected)}`,{},token);if(alive){setTest(result);setDetailError(null);}}catch(e){if(alive)setDetailError({id:selected,message:e instanceof Error?e.message:"Falha ao carregar o teste"});}};
  void load();const timer=setInterval(load,3000);return()=>{alive=false;clearInterval(timer);};
 },[selected,token,revision]);
 const previewId=test?.status==="completed"?test.id:"";
 useEffect(()=>{
  if(!previewId)return;
  let alive=true;const testId=previewId;
  void apiRequest<{html:string}>(`/api/v1/site-lab/tests/${encodeURIComponent(testId)}/preview`,{},token).then(result=>{if(alive){setPreview({id:testId,html:result.html});setPreviewError(null);}}).catch(e=>{if(alive)setPreviewError({id:testId,message:e instanceof Error?e.message:"Não foi possível abrir a prévia"});});
  return()=>{alive=false;};
 },[previewId,token,revision]);
 useEffect(()=>{
  if(!test||!["completed","failed"].includes(test.status)||!announced.current.has(test.id))return;
  announced.current.delete(test.id);notify(test.status==="completed"?{variant:"success",title:"Prévia pronta",description:"O site foi gerado no laboratório."}:{variant:"error",title:"Não foi possível concluir o teste",description:"Confira o motivo e o consumo registrado na auditoria."});
 },[test,notify]);
 async function submit(e:FormEvent){
  e.preventDefault();if(busy||active||!canCreate)return;setBusy(true);
  const input={organization_id:org,...form,city:form.city.trim()||"Cidade exemplo"};const body=JSON.stringify(input);
  if(request.current?.body!==body)request.current={body,id:crypto.randomUUID()};
  try{
   const result=await apiRequest<Test>("/api/v1/site-lab/tests",{method:"POST",body:JSON.stringify({...input,request_id:request.current.id})},token);
   request.current=null;announced.current.add(result.id);setSelected(result.id);setPage(0);setTab("preview");setRevision(r=>r+1);
   notify({variant:"success",title:"Teste criado",description:"Você pode acompanhar a geração e voltar a este teste pelo histórico."});
  }catch(e){notify({variant:"error",title:"Não foi possível criar o teste",description:e instanceof Error?e.message:"Tente novamente."});setRevision(r=>r+1);}finally{setBusy(false);}
 }
 function reuse(){if(!test)return;setForm({name:test.name,niche:test.niche,city:test.city==="Cidade exemplo"?"":test.city,model:test.model,prompt:test.prompt});request.current=null;formStart.current?.focus();notify({variant:"success",title:"Dados carregados no formulário",description:"Edite o prompt e clique em Gerar teste para criar outra versão."});}
 return <div className="space-y-6">
  {test&&preview&&<Dialog.Root open={expandedId===test.id} onOpenChange={open=>{if(!open)setExpandedId("");}}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/60"/><Dialog.Content onCloseAutoFocus={e=>{e.preventDefault();expandButton.current?.focus();}} className="fixed left-1/2 top-1/2 z-[51] max-h-[94dvh] w-[96vw] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white shadow-xl outline-none"><div className="flex items-center justify-between gap-3 p-4"><div><Dialog.Title className="font-semibold">Prévia ampliada · {test.name}</Dialog.Title><Dialog.Description className="text-xs text-slate-500">{width==="desktop"?"Desktop · 1440 px":"Celular · 375 px"} · rolagem e efeitos ativos · links externos desativados</Dialog.Description></div><Dialog.Close aria-label="Fechar prévia ampliada"><X size={20}/></Dialog.Close></div><PreviewFrame html={preview} name={test.name} mode={width}/></Dialog.Content></Dialog.Portal></Dialog.Root>}
  <div><h2 className="text-xl font-bold">Laboratório de sites</h2><p className="mt-2 max-w-3xl text-sm text-slate-600">Teste o gerador com uma empresa fictícia e ajuste o prompt antes de usá-lo nas prospecções. A prévia fica aqui na plataforma, sem publicação na Vercel ou envio de mensagens.</p></div>
  <div className="grid items-start gap-5 xl:grid-cols-[minmax(300px,390px)_minmax(0,1fr)]">
   <section aria-labelledby="lab-form-title" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
    <h3 id="lab-form-title" className="font-semibold">Novo teste</h3>
    <form onSubmit={submit} className="mt-4 space-y-4"><fieldset disabled={!canCreate||busy} className="space-y-4">
     <label className="block text-sm font-medium">Nome fictício<input ref={formStart} required minLength={2} maxLength={160} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className={inputClass} placeholder="Ex.: Aurora Estética"/></label>
     <label className="block text-sm font-medium">Nicho<input required minLength={2} maxLength={120} value={form.niche} onChange={e=>setForm({...form,niche:e.target.value})} className={inputClass} placeholder="Ex.: clínica de estética"/></label>
     <label className="block text-sm font-medium">Cidade (opcional)<input minLength={2} maxLength={160} value={form.city} onChange={e=>setForm({...form,city:e.target.value})} className={inputClass} placeholder="Ex.: Mossoró"/></label>
     <SiteModelSelector value={form.model} onChange={model=>setForm({...form,model})} options={settings?.site_model_options||[]}/>
     <label className="block text-sm font-medium">Prompt do teste<textarea required minLength={20} maxLength={20000} rows={9} value={form.prompt} onChange={e=>setForm({...form,prompt:e.target.value})} className={inputClass} /></label>
     <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"><button type="button" onClick={()=>setForm({...form,prompt:settings?.site_generation_prompt||settings?.default_site_generation_prompt||""})} className="font-semibold text-blue-700">Carregar prompt configurado</button><span>{form.prompt.length.toLocaleString("pt-BR")} / 20.000</span></div>
     <p className="text-xs leading-relaxed text-slate-500">Cada teste real consome IA para identidade visual, duas imagens e montagem do site. O custo fica registrado mesmo se uma etapa falhar. Editar este formulário não altera o prompt oficial dos sites.</p>
     <button disabled={busy||active||!canCreate} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy||active?<Loader2 size={17} className="animate-spin"/>:<FlaskConical size={17}/>} {busy?"Criando teste...":active?"Teste em andamento":"Gerar teste"}</button>
    </fieldset></form>
    {!canCreate&&<p className="mt-3 text-sm text-slate-500">Seu perfil permite consultar os testes. Administradores e operadores podem gerar novas versões.</p>}
   </section>
   <section aria-label="Teste selecionado" className="min-w-0 overflow-hidden rounded-2xl border bg-white">
    <div className="border-b border-slate-200 p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="break-words font-semibold">{test?.name||"Prévia do site"}</h3>{test&&<p className="mt-1 text-xs text-slate-500">{test.niche} · {statusNames[test.status]}{test.usage?.source==="mock"?" · Simulação sem IA":""}</p>}</div>{test&&canCreate&&<button onClick={reuse} className="flex items-center gap-2 text-xs font-semibold text-blue-700"><RotateCcw size={14}/>Reutilizar dados e prompt</button>}</div></div>
    {detailError&&<p role="alert" className="p-5 text-sm text-red-700">{detailError}<button onClick={()=>setRevision(r=>r+1)} className="ml-2 underline">Tentar novamente</button></p>}
    <Tabs.Root value={tab} onValueChange={setTab}><Tabs.List aria-label="Visualização do teste" className="flex gap-3 border-b border-slate-200 px-5"><Tabs.Trigger value="preview" className="border-b-2 border-transparent px-1 py-3 text-sm font-semibold data-[state=active]:border-blue-600 data-[state=active]:text-blue-700">Prévia</Tabs.Trigger><Tabs.Trigger value="audit" className="border-b-2 border-transparent px-1 py-3 text-sm font-semibold data-[state=active]:border-blue-600 data-[state=active]:text-blue-700">Auditoria</Tabs.Trigger></Tabs.List>
     <Tabs.Content value="preview" className="outline-none">
      {!selected&&<div className="grid min-h-96 place-items-center p-8 text-center text-sm text-slate-500">Preencha os dados e gere seu primeiro teste.</div>}
      {selected&&!test&&!detailError&&<p className="p-8 text-sm text-slate-500">Carregando teste...</p>}
      {test&&(test.status==="queued"||test.status==="running")&&<div className="flex min-h-96 flex-col items-center justify-center gap-4 p-8 text-center"><Loader2 className="animate-spin text-blue-600"/><p role="status" className="font-medium">{test.stage}</p><p className="max-w-sm text-sm text-slate-500">A geração pode levar alguns minutos. Você pode sair desta página e voltar pelo histórico.</p></div>}
      {test?.status==="failed"&&<div role="alert" className="min-h-64 p-6"><h4 className="font-semibold text-red-700">{test.stage}</h4><p className="mt-3 text-sm text-slate-600">{test.error_message}</p><p className="mt-3 text-sm text-slate-500">A aba Auditoria mantém o prompt, modelo e consumo registrado. Para tentar outra versão, reutilize os dados e gere um novo teste.</p></div>}
      {test?.status==="completed"&&<><div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-4 py-3"><div role="group" aria-label="Largura da prévia" className="flex flex-wrap gap-2">{(["desktop","mobile"] as const).map(size=><button key={size} aria-pressed={width===size} onClick={()=>setWidth(size)} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${width===size?"border-blue-300 bg-blue-50 text-blue-700":"bg-white text-slate-600"}`}>{size==="desktop"?<Monitor size={15}/>:<Smartphone size={15}/>} {size==="desktop"?"Desktop":"Celular"}</button>)}{preview&&<button ref={expandButton} onClick={()=>setExpandedId(test.id)} className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-semibold text-slate-600"><Maximize2 size={15}/>Ampliar</button>}</div><p className="text-xs text-slate-500">Prévia isolada · rolagem e efeitos ativos · links externos desativados</p></div>{previewError?<p role="alert" className="p-6 text-sm text-red-700">{previewError}<button onClick={()=>setRevision(r=>r+1)} className="ml-2 underline">Abrir novamente</button></p>:preview?<PreviewFrame key={test.id} html={preview} name={test.name} mode={width}/>:<p className="p-8 text-sm text-slate-500">Preparando a prévia...</p>}</>}
     </Tabs.Content>
     <Tabs.Content value="audit" className="space-y-5 p-5 outline-none">{test?<><dl className="grid gap-4 text-sm sm:grid-cols-2">{[["Nome fictício",test.name],["Nicho",test.niche],["Cidade",test.city],["Modelo solicitado",test.model],["Criado por",test.created_by_name||"Usuário da organização"],["Data",date(test.created_at)],["Status",statusNames[test.status]],["Versão do gerador",String(test.engine_version)]].map(([label,value])=><div key={label}><dt className="text-slate-500">{label}</dt><dd className="mt-1 break-words font-medium">{value}</dd></div>)}</dl><SiteUsage usage={test.usage}/><label className="block text-sm font-semibold">Prompt usado neste teste<textarea readOnly rows={10} value={test.prompt} className={`${inputClass} font-normal`}/></label><p className="text-xs text-slate-500">Este registro mantém o texto usado na geração, mesmo que você edite o formulário ou o prompt oficial depois.</p>{test.effective_prompt&&<details><summary className="cursor-pointer text-sm font-semibold">Instruções completas aplicadas ao HTML</summary><textarea aria-label="Instruções completas aplicadas ao HTML" readOnly rows={10} value={test.effective_prompt} className={`${inputClass} text-xs`}/></details>}{test.error_message&&<p role="alert" className="text-sm text-red-700">{test.error_message}</p>}</>:<p className="text-sm text-slate-500">Selecione um teste para consultar a auditoria.</p>}</Tabs.Content>
    </Tabs.Root>
   </section>
  </div>
  <section aria-labelledby="lab-history-title" className="overflow-hidden rounded-2xl border bg-white"><div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 p-5"><div><h3 id="lab-history-title" className="font-semibold">Histórico de testes</h3><p className="mt-1 text-xs text-slate-500">{history?.total||0} testes · custo registrado no laboratório: {money(history?.totals.estimated_cost_usd||0)}{history?.totals.unpriced?" · total parcial, há consumo indisponível":""}</p></div></div>{historyError&&<p role="alert" className="p-5 text-sm text-red-700">{historyError}</p>}{!history&&!historyError&&<p className="p-5 text-sm text-slate-500">Carregando histórico...</p>}{history?.items.map(item=><button key={item.id} onClick={()=>{setSelected(item.id);setTab("preview");}} aria-pressed={selected===item.id} className={`flex w-full flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 text-left last:border-0 hover:bg-slate-50 ${selected===item.id?"bg-blue-50/70":""}`}><span className="min-w-0 flex-1 basis-64"><b className="block break-words text-sm">{item.name}</b><small className="mt-1 block break-words text-slate-500">{item.niche} · {item.model} · {date(item.created_at)}</small></span><span className="text-xs text-slate-600">{statusNames[item.status]} · {item.usage?.estimated_cost_usd==null?"Custo indisponível":money(item.usage.estimated_cost_usd)}</span></button>)}{history&&!history.items.length&&<p className="p-6 text-sm text-slate-500">Nenhum teste nesta página.</p>}{history&&history.total>20&&<div className="flex items-center justify-between gap-3 border-t p-4 text-sm"><button disabled={!page} onClick={()=>setPage(p=>p-1)} className="font-semibold text-blue-700 disabled:text-slate-400">Anterior</button><span>Página {page+1} de {Math.ceil(history.total/20)}</span><button disabled={(page+1)*20>=history.total} onClick={()=>setPage(p=>p+1)} className="font-semibold text-blue-700 disabled:text-slate-400">Próxima</button></div>}</section>
 </div>;
}
