"use client";
import {useEffect,useRef,useState} from "react";
export function PreviewFrame({html,name,mode}:{html:string;name:string;mode:"desktop"|"mobile"}){
 const container=useRef<HTMLDivElement>(null),[available,setAvailable]=useState(0);
 useEffect(()=>{const node=container.current;if(!node)return;const observer=new ResizeObserver(entries=>setAvailable(entries[0]?.contentRect.width||0));observer.observe(node);return()=>observer.disconnect();},[]);
 const target=mode==="mobile"?375:1440,scale=available?Math.min(1,available/target):1;
 return <div className="bg-slate-100 p-2 sm:p-4"><div ref={container} className="w-full overflow-hidden"><div className="relative mx-auto h-[720px]" style={{width:available?target*scale:"100%"}}><iframe title={`Prévia de ${name}`} sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={html} className="absolute left-0 top-0 block origin-top-left border-0 bg-white shadow-sm" style={{width:target,height:720/scale,transform:`scale(${scale})`,visibility:available?"visible":"hidden"}}/></div></div></div>;
}
