import {createHash} from "node:crypto";
import {normalizeText} from "./normalization.js";
import type {SearchCandidate,OperationCompany} from "./types.js";

// Seed provides a reproducible company context, not a finite catalog of designs.
// The art director creates the actual palette, concept, composition and photo briefs.
export function siteDesignBrief(candidate:SearchCandidate){
 const hash=createHash("sha256").update([candidate.name,candidate.city,candidate.category,candidate.address||""].map(normalizeText).join("|")).digest("hex");
 const explorations=[
  "Explore fotografia vertical deslocada à esquerda e tipografia de marca à direita. Evite fotografia panorâmica abaixo de um título em linha. Imagem principal com gesto, objeto ou recorte de atividade, não repetir o mesmo retrato frontal.",
  "Explore uma abertura fotográfica imersiva com hierarquia de marca clara e contraste legível; seções posteriores com proporções desiguais. Preserve o foco da imagem, sem texto sobre rostos.",
  "Explore uma abertura em colagem editorial com as duas fotos em tamanhos diferentes, tipografia contemporânea e áreas de cor marcantes. Evite título serifado em linha sobre uma foto panorâmica e fundo bege. Considere tons frios coerentes ao segmento.",
  "Explore uma composição central de marca com detalhe macro de materiais/objeto como protagonista, não um retrato de pessoa. Use cor com presença e contraste, evitando o mesmo creme/terracota de clínicas genéricas.",
  "Explore uma marca contemporânea com tipografia sans expressiva, bloco de cor e foto fora do eixo; navegação precisa e conteúdo em faixas com densidade alternada. Não use uma página inteiramente creme com serifas finas.",
  "Explore uma direção de revista boutique com contraste escuro/claro, fotografia vertical em moldura e título escalonado; contato integrado de forma compacta. Fotografia com enquadramento e cenário diferentes de outros projetos recentes.",
 ];
 return {version:4 as const,seed:hash.slice(0,12),segment:candidate.category,typography:{id:"manrope"},direction:"Crie uma identidade individual a partir da empresa, do segmento e das preferências; não selecione um template ou uma combinação de cores aleatória.",creative_constraint:explorations[parseInt(hash.slice(0,4),16)%explorations.length]!};
}

export function recentSiteDesigns(links:Pick<OperationCompany,"id"|"organization_id"|"updated_at"|"site_generation_usage">[],organizationId:string,excludeId:string){
 return links.filter(link=>link.organization_id===organizationId&&link.id!==excludeId&&link.site_generation_usage?.design).sort((a,b)=>b.updated_at.localeCompare(a.updated_at)).slice(0,5).map(link=>link.site_generation_usage!.design!);
}
