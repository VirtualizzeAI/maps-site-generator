"use client";

import {useRef} from "react";
import {Dialog} from "radix-ui";
import {ArrowRight,Globe2,Monitor,X} from "lucide-react";

export type ProspectingKind = "sites" | "web";

export function NewProspectingChooser({close,select,returnFocus}:{close:()=>void;select:(kind:ProspectingKind)=>void;returnFocus:()=>void}) {
  const selected = useRef(false);
  const options = [
    {kind:"sites" as const,label:"Prospecção de sites",description:"Encontrar empresas para criação de sites e abordagem.",icon:Monitor},
    {kind:"web" as const,label:"Prospecção web",description:"Pesquisar empresas, responsáveis e contatos na web.",icon:Globe2},
  ];

  return <Dialog.Root open onOpenChange={open=>{if(!open)close();}}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/40" />
      <Dialog.Content onCloseAutoFocus={event=>{event.preventDefault();if(!selected.current)returnFocus();}} className="fixed left-1/2 top-1/2 z-[51] max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl outline-none">
        <div className="flex items-center justify-between gap-3">
          <Dialog.Title className="text-lg font-semibold">Nova operação</Dialog.Title>
          <Dialog.Close aria-label="Fechar seleção de prospecção" className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"><X size={20} /></Dialog.Close>
        </div>
        <Dialog.Description className="mt-1 text-sm text-slate-500">Que tipo de prospecção deseja iniciar?</Dialog.Description>
        <div className="mt-4 space-y-2">
          {options.map(({kind,label,description,icon:Icon})=><button key={kind} onClick={()=>{selected.current=true;select(kind);}} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left hover:border-blue-400 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600">
            <span className="rounded-lg bg-blue-50 p-2 text-blue-600"><Icon size={20} /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{label}</span><span className="mt-1 block text-xs text-slate-500">{description}</span></span>
            <ArrowRight size={16} className="shrink-0 text-slate-400" />
          </button>)}
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
