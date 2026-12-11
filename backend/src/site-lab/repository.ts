import type {PoolClient} from "pg";
import {database} from "../database.js";
import {ApiError,id} from "../auth.js";
import type {SiteGenerationUsage} from "../site-usage.js";
import type {LabTest,LabInput,LabArtifact} from "./types.js";
import {SITE_DESIGN_VERSION} from "../site-design-playbook.js";

async function event(client:PoolClient,test:LabTest,kind:string,payload:Record<string,unknown>={}){
 await client.query("insert into public.events(id,organization_id,actor_id,event_type,payload) values($1,$2,$3,$4,$5)",[id(),test.organization_id,test.created_by,kind,JSON.stringify({site_lab_test_id:test.id,...payload})]);
}
const sameInput=(a:LabTest,b:LabInput)=>a.name===b.name&&a.niche===b.niche&&a.city===b.city&&a.model===b.model&&a.prompt===b.prompt;
export const labRepository={
 async create(input:LabInput,userId:string):Promise<LabTest>{
  const client=await database().connect();
  try{
   await client.query("begin");
   const result=await client.query<LabTest>(`insert into public.site_lab_tests(id,organization_id,created_by,request_id,name,niche,city,model,prompt,status,stage,engine_version)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9,'queued','Aguardando geração',$10) on conflict(organization_id,request_id) do nothing returning *`,[id(),input.organization_id,userId,input.request_id,input.name,input.niche,input.city,input.model,input.prompt,SITE_DESIGN_VERSION]);
   let test=result.rows[0];
   if(!test){test=(await client.query<LabTest>("select * from public.site_lab_tests where organization_id=$1 and request_id=$2",[input.organization_id,input.request_id])).rows[0];if(!test||!sameInput(test,input))throw new ApiError(409,"Esta solicitação já foi usada com outros dados. Atualize o formulário e tente novamente.");}
   else await event(client,test,"site_lab_created",{model:test.model,name:test.name,niche:test.niche});
   await client.query("commit");return test;
  }catch(error){await client.query("rollback");if((error as {code?:string}).code==="23505")throw new ApiError(409,"Já existe um teste em andamento nesta organização. Aguarde sua conclusão.");throw error;}finally{client.release();}
 },
 async list(org:string,offset:number){
  const [list,totals]=await Promise.all([
   database().query<LabTest>(`select t.id,t.organization_id,t.created_by,p.name as created_by_name,t.name,t.niche,t.city,t.model,t.status,t.stage,t.usage,t.error_message,t.engine_version,t.created_at,t.updated_at,t.started_at,t.finished_at
    from public.site_lab_tests t join public.profiles p on p.id=t.created_by where t.organization_id=$1 order by t.created_at desc,t.id desc limit 20 offset $2`,[org,offset]),
   database().query<{total:number;estimated_cost_usd:number;unpriced:number;active:number}>(`select count(*)::int as total,count(*) filter(where status in ('queued','running'))::int as active,coalesce(sum((usage->>'estimated_cost_usd')::numeric),0)::float8 as estimated_cost_usd,count(*) filter(where status in ('completed','failed') and (usage->>'estimated_cost_usd') is null)::int as unpriced from public.site_lab_tests where organization_id=$1`,[org])
  ]);
  return {items:list.rows,total:totals.rows[0]!.total,totals:totals.rows[0]!};
 },
 async get(testId:string){return (await database().query<LabTest>("select t.*,p.name as created_by_name from public.site_lab_tests t join public.profiles p on p.id=t.created_by where t.id=$1",[testId])).rows[0];},
 async artifact(testId:string,org:string){return (await database().query<LabArtifact>("select html,assets from public.site_lab_artifacts where test_id=$1 and organization_id=$2",[testId,org])).rows[0];},
 async claim():Promise<LabTest|undefined>{
  const client=await database().connect();
  try{await client.query("begin");const test=(await client.query<LabTest>(`update public.site_lab_tests set status='running',stage='Definindo identidade visual',started_at=now(),updated_at=now(),engine_version=5 where id=(select id from public.site_lab_tests where status='queued' order by created_at,id for update skip locked limit 1) and status='queued' returning *`)).rows[0];if(test)await event(client,test,"site_lab_started");await client.query("commit");return test;}catch(error){await client.query("rollback");throw error;}finally{client.release();}
 },
 async usage(test:LabTest,usage:SiteGenerationUsage,stage:string){await database().query("update public.site_lab_tests set usage=$3,stage=$4,updated_at=now() where id=$1 and organization_id=$2 and status='running'",[test.id,test.organization_id,JSON.stringify(usage),stage]);},
 async prompt(test:LabTest,instructions:string,input:string){await database().query("update public.site_lab_tests set effective_prompt=$3,generation_input=$4,updated_at=now() where id=$1 and organization_id=$2 and status='running'",[test.id,test.organization_id,instructions,input]);},
 async complete(test:LabTest,artifact:LabArtifact){
  const client=await database().connect();try{await client.query("begin");const changed=await client.query("update public.site_lab_tests set status='completed',stage='Prévia pronta',finished_at=now(),updated_at=now() where id=$1 and organization_id=$2 and status='running' returning id",[test.id,test.organization_id]);if(changed.rowCount!==1)throw new Error("Teste deixou de estar em processamento");await client.query("insert into public.site_lab_artifacts(test_id,organization_id,html,assets) values($1,$2,$3,$4)",[test.id,test.organization_id,artifact.html,JSON.stringify(artifact.assets)]);await event(client,test,"site_lab_completed");await client.query("commit");}catch(error){await client.query("rollback");throw error;}finally{client.release();}
 },
 async fail(test:LabTest,message:string){
  const client=await database().connect();try{await client.query("begin");const changed=await client.query("update public.site_lab_tests set status='failed',stage='Falha na geração',error_message=$3,finished_at=now(),updated_at=now() where id=$1 and organization_id=$2 and status='running' returning id",[test.id,test.organization_id,message]);if(changed.rowCount)await event(client,test,"site_lab_failed");await client.query("commit");}catch(error){await client.query("rollback");throw error;}finally{client.release();}
 },
 async recoverInterrupted(){await database().query(`with interrupted as(update public.site_lab_tests set status='failed',stage='Geração interrompida',error_message='O servidor reiniciou durante este teste. O consumo registrado foi preservado; gere outro teste se desejar continuar.',finished_at=now(),updated_at=now() where status='running' returning id,organization_id,created_by) insert into public.events(id,organization_id,actor_id,event_type,payload) select gen_random_uuid(),organization_id,created_by,'site_lab_interrupted',jsonb_build_object('site_lab_test_id',id) from interrupted`);},
 async recent(org:string){return (await database().query<{design:NonNullable<SiteGenerationUsage["design"]>}>("select usage->'design' as design from public.site_lab_tests where organization_id=$1 and status='completed' and usage->'design' is not null order by created_at desc limit 5",[org])).rows.map(r=>r.design);}
};
