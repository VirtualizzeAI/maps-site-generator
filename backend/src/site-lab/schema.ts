import {z} from "zod";
export const labInputSchema=z.object({organization_id:z.uuid(),request_id:z.uuid(),name:z.string().trim().min(2).max(160),niche:z.string().trim().min(2).max(120),city:z.string().trim().min(2).max(160).default("Cidade exemplo"),model:z.string().trim().min(1).max(120),prompt:z.string().trim().min(20).max(20000)}).strict();
export const labListSchema=z.object({organization_id:z.uuid(),offset:z.coerce.number().int().min(0).max(1000000).default(0)});
export const labParamsSchema=z.object({id:z.uuid()});
