import type {SiteGenerationUsage} from "../site-usage.js";
export type LabStatus="queued"|"running"|"completed"|"failed";
export interface LabTest {
 id:string;organization_id:string;created_by:string;created_by_name?:string;request_id:string;
 name:string;niche:string;city:string;model:string;prompt:string;effective_prompt:string|null;generation_input:string|null;
 status:LabStatus;stage:string;usage:SiteGenerationUsage|null;error_message:string|null;engine_version:number;
 created_at:string;updated_at:string;started_at:string|null;finished_at:string|null;
}
export interface LabArtifact {html:string;assets:{file:string;data:string}[]}
export type LabInput=Pick<LabTest,"organization_id"|"request_id"|"name"|"niche"|"city"|"model"|"prompt">;
