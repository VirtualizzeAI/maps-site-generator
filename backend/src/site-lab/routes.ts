import type {FastifyInstance} from "fastify";
import {ApiError,currentUser,membership} from "../auth.js";
import {labRepository} from "./repository.js";
import {labInputSchema,labListSchema,labParamsSchema} from "./schema.js";
import {labPreview} from "./preview.js";
export function registerSiteLabRoutes(app:FastifyInstance){
 app.post("/api/v1/site-lab/tests",async request=>{const user=await currentUser(request),input=labInputSchema.parse(request.body);membership(user.id,input.organization_id,["admin","operator"]);return labRepository.create(input,user.id);});
 app.get("/api/v1/site-lab/tests",async request=>{const user=await currentUser(request),query=labListSchema.parse(request.query);membership(user.id,query.organization_id);return labRepository.list(query.organization_id,query.offset);});
 app.get("/api/v1/site-lab/tests/:id",async request=>{const user=await currentUser(request),{id}=labParamsSchema.parse(request.params),test=await labRepository.get(id);if(!test)throw new ApiError(404,"Teste não encontrado");membership(user.id,test.organization_id);return test;});
 app.get("/api/v1/site-lab/tests/:id/preview",async(request,reply)=>{const user=await currentUser(request),{id}=labParamsSchema.parse(request.params),test=await labRepository.get(id);if(!test)throw new ApiError(404,"Teste não encontrado");membership(user.id,test.organization_id);if(test.status!=="completed")throw new ApiError(409,"A prévia ainda não está disponível");const artifact=await labRepository.artifact(id,test.organization_id);if(!artifact)throw new ApiError(404,"Prévia não encontrada");reply.header("Cache-Control","private, no-store");return {html:labPreview(artifact)};});
}
