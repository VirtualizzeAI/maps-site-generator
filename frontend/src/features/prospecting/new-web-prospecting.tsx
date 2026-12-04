"use client";
import {useState} from "react";
import {Dialog} from "radix-ui";
import {Loader2,X} from "lucide-react";
import {apiRequest} from "@/services/api/client";
import {useActionNotification} from "@/components/action-notifications";
import {analysisModelOptions,type AnalysisModel} from "@/components/advanced-analysis";
import {useRouter} from "next/navigation";
import type {Operation} from "./types";

export function NewWebProspecting({org,token,canCreate,close,returnFocus}:{org:string;token:string;canCreate:boolean;close:()=>void;returnFocus:()=>void}) {
 const router=useRouter(),notify=useActionNotification();
 const [busy,setBusy]=useState(false);
 const [form,setForm]=useState({niche:"",city:"",target_count:10,collect_linkedin:true,collect_contacts:true,model:"gpt-6.1-sol" as AnalysisModel});
 async function create(e:React.FormEvent){e.preventDefault();if(busy||!canCreate||(!form.collect_linkedin&&!form.collect_contacts))return;setBusy(true);try{const op=await apiRequest<Operation>("/api/v1/prospecting/operations",{method:"POST",body:JSON.stringify({...form,organization_id:org})},token);close();notify({variant:"success",title:"Prospecção criada",description:"A pesquisa foi adicionada à fila."});router.push(`/prospecting/operations/${op.id}`);}catch(e){notify({variant:"error",title:"Não foi possível criar a prospecção",description:e instanceof Error?e.message:"Tente novamente."});}finally{setBusy(false);}}
 return (
  <Dialog.Root open onOpenChange={value=>{if(!value&&!busy)close();}}><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/40" /><Dialog.Content onCloseAutoFocus={e=>{e.preventDefault();returnFocus();}} className="fixed right-0 top-0 z-[51] h-dvh w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl outline-none"><div className="flex items-start justify-between gap-3"><Dialog.Title className="text-xl font-bold">Nova prospecção web</Dialog.Title><Dialog.Close aria-label="Fechar nova prospecção" disabled={busy}><X /></Dialog.Close></div><Dialog.Description className="mt-2 text-sm text-slate-500">Escolha o nicho, a cidade e os dados que deseja pesquisar. Resultados dependem das fontes públicas disponíveis.</Dialog.Description>
   <form onSubmit={create} className="mt-6 space-y-5"><fieldset disabled={busy} className="space-y-5">
    <label className="block text-sm font-medium">Nicho<input required minLength={2} maxLength={120} value={form.niche} onChange={e=>setForm({...form,niche:e.target.value})} className="mt-2 w-full rounded-xl border px-4 py-3" placeholder="Ex.: clínicas odontológicas" /></label>
    <label className="block text-sm font-medium">Cidade<input required minLength={2} maxLength={160} value={form.city} onChange={e=>setForm({...form,city:e.target.value})} className="mt-2 w-full rounded-xl border px-4 py-3" placeholder="Ex.: Mossoró" /></label>
    <label className="block text-sm font-medium">Quantidade de empresas<input type="number" required min={1} max={30} value={form.target_count} onChange={e=>setForm({...form,target_count:Number(e.target.value)})} className="mt-2 w-full rounded-xl border px-4 py-3" /></label><p className="text-xs text-slate-500">Até 30 empresas por operação. A pesquisa pode retornar menos se não houver fontes suficientes.</p>
    <fieldset className="space-y-3 rounded-xl border bg-slate-50 p-4"><legend className="px-1 text-sm font-semibold">Dados desejados</legend>
     <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={form.collect_linkedin} onChange={e=>setForm({...form,collect_linkedin:e.target.checked})} className="h-4 w-4 accent-blue-600" />LinkedIn e responsáveis</label>
     <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={form.collect_contacts} onChange={e=>setForm({...form,collect_contacts:e.target.checked})} className="h-4 w-4 accent-blue-600" />Redes sociais e telefones</label>
     {!form.collect_linkedin&&!form.collect_contacts&&<p role="alert" className="text-xs text-red-600">Selecione pelo menos um grupo de dados.</p>}
    </fieldset>
    <label className="block text-sm font-medium">Modelo da pesquisa<select value={form.model} onChange={e=>setForm({...form,model:e.target.value as AnalysisModel})} className="mt-2 w-full rounded-xl border px-3 py-3">{analysisModelOptions.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
    <p className="text-xs text-slate-500">Pesquisa e análise consomem tokens e chamadas web. Site existente, análise rápida e CNPJ são pesquisados em todas as opções. LinkedIn e responsáveis inclui sócios/fundadores e CRM médico quando aplicável. Redes sociais e telefones inclui contatos cadastrais/profissionais públicos.</p>
    <button disabled={busy||(!form.collect_linkedin&&!form.collect_contacts)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 p-3 font-semibold text-white disabled:opacity-50">{busy&&<Loader2 size={16} className="animate-spin" />}{busy?"Criando...":"Criar prospecção"}</button>
   </fieldset></form>
  </Dialog.Content></Dialog.Portal></Dialog.Root>
 );
}
