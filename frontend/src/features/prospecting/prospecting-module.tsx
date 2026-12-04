"use client";
import {useEffect,useRef,useState} from "react";
import {Loader2,Search} from "lucide-react";
import {apiRequest} from "@/services/api/client";
import Link from "next/link";
import {NewWebProspecting} from "./new-web-prospecting";
import type {Operation} from "./types";
import {labels,usd} from "./result-details";
export function ProspectingModule({org,token,canCreate}:{org:string;token:string;canCreate:boolean}) {
 const newButton=useRef<HTMLButtonElement>(null);
 const [operations,setOperations]=useState<Operation[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[open,setOpen]=useState(false);
 useEffect(()=>{let active=true;const load=async()=>{try{const list=await apiRequest<Operation[]>(`/api/v1/prospecting/operations?organization_id=${encodeURIComponent(org)}`,{},token);if(active){setOperations(list);setError("");}}catch(e){if(active)setError(e instanceof Error?e.message:"Falha ao carregar prospecções");}finally{if(active)setLoading(false);}};void load();const timer=setInterval(load,3000);return()=>{active=false;clearInterval(timer);};},[org,token]);
 return <div className="space-y-5">
  <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold">Prospecção web</h2><p className="mt-1 max-w-2xl text-sm text-slate-500">Encontre empresas e dados comerciais com pesquisa web pela IA. Não gera sites nem envia mensagens.</p></div>{canCreate&&<button ref={newButton} onClick={()=>setOpen(true)} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Search size={16} />Nova prospecção</button>}</div>
  {error&&<p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
  {open&&<NewWebProspecting org={org} token={token} canCreate={canCreate} close={()=>setOpen(false)} returnFocus={()=>newButton.current?.focus()} />}
  {loading&&<p className="flex items-center gap-2 text-sm text-slate-500"><Loader2 size={16} className="animate-spin" />Carregando prospecções...</p>}
  <section aria-label="Histórico de prospecções" className="overflow-hidden rounded-xl border bg-white"><h3 className="border-b px-4 py-3 font-semibold">Operações de prospecção</h3>{operations.map(op=><Link key={op.id} href={`/prospecting/operations/${op.id}`} className="flex w-full flex-wrap items-center justify-between gap-2 border-b px-4 py-3 text-left last:border-0 hover:bg-slate-50"><span className="min-w-0 break-words"><b className="text-sm">{op.niche} em {op.city}</b><small className="mt-1 block text-slate-500">{new Date(op.created_at).toLocaleString("pt-BR")} · {op.model} · {op.collect_linkedin?"LinkedIn/responsáveis":""}{op.collect_linkedin&&op.collect_contacts?" + ":""}{op.collect_contacts?"Redes/telefones":""}</small></span><span className="text-xs text-slate-600">{labels[op.status]||op.status} · {op.analyzed_count}/{op.found_count} empresas{op.totals?` · ${usd(op.totals.estimated_cost_usd)}`:""}</span></Link>)}{!loading&&!operations.length&&<p className="p-6 text-center text-sm text-slate-500">Nenhuma prospecção criada.</p>}</section>
 </div>;
}
