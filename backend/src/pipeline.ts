import { processProspectingOperation } from "./prospecting-worker.js";
import { config } from "./config.js";
import {recentSiteDesigns} from "./site-design.js";
import { id, now } from "./auth.js";
import { analyzeAdvanced } from "./integrations/advanced-analyzer.js";
import { analyzePresence } from "./integrations/analyzer.js";
import { searchCompanies } from "./integrations/search.js";
import { createSite } from "./integrations/site.js";
import { sendWhatsApp } from "./integrations/whatsapp.js";
import { identities, normalizeText } from "./normalization.js";
import { store } from "./store.js";
import { waitForAutomaticSendInterval } from "./automatic-send-interval.js";
import type {
  Company,
  IntegrationSettings,
  Message,
  Operation,
  OperationCompany,
  SearchCandidate,
} from "./types.js";

let processing = false;
const event = (
  organizationId: string,
  operationId: string,
  type: string,
  payload: Record<string, unknown>,
  operationCompanyId: string | null = null,
) => ({
  id: id(),
  organization_id: organizationId,
  operation_id: operationId,
  operation_company_id: operationCompanyId,
  actor_id: null,
  event_type: type,
  payload,
  created_at: now(),
});
const message = (template: string, company: Company, url: string) =>
  template
    .replaceAll("{{empresa}}", company.name)
    .replaceAll("{{nome_empresa}}", company.name)
    .replaceAll("{{cidade}}", company.city || "")
    .replaceAll("{{segmento}}", company.category || "")
    .replaceAll("{{link}}", url)
    .replaceAll("{{site_url}}", url);

function integrationFor(operation: Operation): IntegrationSettings {
  const found = store
    .snapshot()
    .integrations.find(
      (item) => item.organization_id === operation.organization_id,
    );
  if (!found) throw new Error("Configurações de integração não encontradas");
  return found;
}

export async function processNext() {
  if (processing) return false;
  const queued=store.snapshot().operationCompanies.find(x=>x.status==="site_action_queued");
  if(queued){processing=true;try{await processManualSiteAction(queued.id);}finally{processing=false;}return true;}
  const db = store.snapshot(),
    prospecting = db.prospectingOperations?.filter(x=>x.status==="queued").sort((a,b)=>a.created_at.localeCompare(b.created_at))[0],
    operation = db.operations
      .filter(
        (item) =>
          !item.archived_at &&
          (item.status === "queued" ||
            (item.status === "scheduled" &&
              !!item.scheduled_for &&
              new Date(item.scheduled_for) <= new Date())),
      )
      .sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
  if(prospecting&&(!operation||prospecting.created_at.localeCompare(operation.created_at)<0)){processing=true;try{await processProspectingOperation(prospecting.id);}finally{processing=false;}return true;}
  if (!operation) return false;
  processing = true;
  try {
    await processOperation(operation.id);
  } finally {
    processing = false;
  }
  return true;
}

export async function processOperation(operationId: string) {
  let operation = store
    .snapshot()
    .operations.find((item) => item.id === operationId);
  if (!operation) return;
  await store.mutate((db) => {
    const target = db.operations.find((item) => item.id === operationId)!;
    target.status = "searching";
    target.current_stage = "Buscando empresas";
    target.current_company_id = null;
    target.current_company_name = null;
    target.started_at ||= now();
    target.updated_at = now();
    db.events.push(
      event(target.organization_id, operationId, "operation_started", {}),
    );
  });
  try {
    operation = store
      .snapshot()
      .operations.find((item) => item.id === operationId)!;
    const integration = integrationFor(operation),
      candidates = await searchCompanies(
        operation.niche,
        operation.city,
        operation.target_count,
        integration,
      );
    await store.mutate((db) => {
      const target = db.operations.find((item) => item.id === operationId)!;
      target.found_count = candidates.length;
      target.status = "analyzing";
      target.current_stage = "Analisando presença digital";
      target.updated_at = now();
      db.events.push(
        event(target.organization_id, operationId, "search_completed", {
          found: candidates.length,
        }),
      );
    });
    const preparedCandidates = [];
    for (const candidate of candidates) {
      const prepared = await prepareCandidate(operationId, candidate);
      if (prepared) preparedCandidates.push(prepared);
    }
    for (const prepared of preparedCandidates) {
      await store.mutate((db) => {
        const target = db.operations.find((item) => item.id === operationId)!;
        target.current_company_id = prepared.company.id;
        target.current_company_name = prepared.company.name;
        target.current_stage = target.analysis_mode === "advanced" ? "Pesquisando empresa na internet" : "Verificando presença digital";
        target.updated_at = now();
      });
      await processCandidate(operationId, prepared, integration);
    }
    await store.mutate((db) => {
      const target = db.operations.find((item) => item.id === operationId)!;
      const linkIds = db.operationCompanies
          .filter((item) => item.operation_id === operationId)
          .map((item) => item.id),
        pending = db.messages.some(
          (item) =>
            linkIds.includes(item.operation_company_id) &&
            item.status === "pending_approval",
        );
      target.status = pending ? "awaiting_approval" : "completed";
      target.current_company_id = null;
      target.current_company_name = null;
      target.current_stage = pending
        ? "Aguardando aprovação das mensagens"
        : "Operação concluída";
      target.finished_at = pending ? null : now();
      target.updated_at = now();
      db.events.push(
        event(target.organization_id, operationId, "operation_finished", {
          status: target.status,
        }),
      );
    });
  } catch (error) {
    await store.mutate((db) => {
      const target = db.operations.find((item) => item.id === operationId);
      if (target) {
        target.status = "failed";
        target.current_stage = "Operação interrompida";
        target.current_company_id = null;
        target.current_company_name = null;
        target.error_message =
          error instanceof Error ? error.message : String(error);
        target.finished_at = now();
        target.updated_at = now();
        db.events.push(
          event(target.organization_id, operationId, "operation_failed", {
            error: target.error_message,
          }),
        );
      }
    });
  }
}

async function prepareCandidate(
  operationId: string,
  candidate: SearchCandidate,
) {
  return store.mutate((db) => {
    const operation = db.operations.find((item) => item.id === operationId)!;
    const candidateIds = identities(candidate);
    let company = db.companies.find(
      (item) =>
        item.organization_id === operation.organization_id &&
        item.identities.some((identity) => candidateIds.includes(identity)),
    );
    if (!company) {
      const timestamp = now();
      company = {
        id: id(),
        organization_id: operation.organization_id,
        name: candidate.name,
        normalized_name: normalizeText(candidate.name),
        phone: candidate.phone,
        other_phones: candidate.other_phones,
        email: candidate.email,
        address: candidate.address,
        city: candidate.city,
        category: candidate.category,
        website: candidate.website,
        maps_url: candidate.maps_url,
        social_links: candidate.social_links,
        source: "google_maps",
        source_id: candidate.source_id,
        identities: candidateIds,
        raw_data: candidate.raw_data,
        first_seen_at: timestamp,
        prospected_at: null,
        prospected_operation_id: null,
        archived_at: null,
        archived_by: null,
        created_at: timestamp,
        updated_at: timestamp,
      };
      db.companies.push(company);
    } else {
      company.phone ||= candidate.phone;
      company.other_phones = [
        ...new Set([...company.other_phones, ...candidate.other_phones]),
      ];
      company.email ||= candidate.email;
      company.address ||= candidate.address;
      company.city ||= candidate.city;
      company.category ||= candidate.category;
      company.website ||= candidate.website;
      company.maps_url ||= candidate.maps_url;
      company.social_links = [
        ...new Set([...company.social_links, ...candidate.social_links]),
      ];
      company.raw_data = { ...company.raw_data, ...candidate.raw_data };
      company.updated_at = now();
    }
    if (
      db.operationCompanies.some(
        (item) =>
          item.operation_id === operationId && item.company_id === company!.id,
      )
    )
      return null;
    const timestamp = now(),
      link: OperationCompany = {
        id: id(),
        organization_id: operation.organization_id,
        operation_id: operationId,
        company_id: company.id,
        status: "found",
        discard_reason: null,
        score: null,
        generated_site_url: null,
        final_message: null,
        created_at: timestamp,
        updated_at: timestamp,
      };
    db.operationCompanies.push(link);
    const previous = db.operationCompanies.some(
      (item) =>
        item.company_id === company!.id &&
        item.operation_id !== operationId &&
        item.status !== "failed",
    );
    if (company.prospected_at || previous) {
      link.status = "blocked_history";
      link.discard_reason = "Empresa já registrada em uma operação anterior";
      operation.blocked_count++;
      db.events.push(
        event(
          operation.organization_id,
          operationId,
          "company_blocked",
          { company: company.name },
          link.id,
        ),
      );
      return null;
    }
    return { company: structuredClone(company), linkId: link.id, candidate };
  });
}

async function processCandidate(
  operationId: string,
  prepared: { company: Company; linkId: string; candidate: SearchCandidate },
  integration: IntegrationSettings,
) {
  const candidate = prepared.candidate;
  try {
    const operation = store.snapshot().operations.find(item => item.id === operationId)!;
    const report = operation.analysis_mode === "advanced" && candidate.phone
      ? await analyzeAdvanced(candidate, integration, operation.analysis_model || "gpt-6.1-sol", async usage => {
          await store.mutate(db => {
            const link = db.operationCompanies.find(item => item.id === prepared.linkId)!;
            link.advanced_analysis = {model: operation.analysis_model || "gpt-6.1-sol", decision:"analysis_inconclusive", reason:"Pesquisa recebida, validando evidências.", confidence:0, sources:[], websites:[], usage, checked_at:now()};
          });
        }) : null;
    if (report) await store.mutate(db => {
      const link = db.operationCompanies.find(item => item.id === prepared.linkId)!;
      link.advanced_analysis = report;
      db.events.push(event(operation.organization_id, operationId, "advanced_analysis_completed", {model:report.model,decision:report.decision,estimated_cost_usd:report.usage?.estimated_cost_usd ?? null}, link.id));
    });
    const analysis = report ? {score: report.confidence, decision: report.decision, evidence:{reason:report.reason}, discovered:{emails:[],phones:[],socialLinks:[]}} : await analyzePresence(candidate);
    await store.mutate((db) => {
      const company = db.companies.find(
        (item) => item.id === prepared.company.id,
      )!;
      company.email ||= analysis.discovered.emails[0] || null;
      company.other_phones = [
        ...new Set([...company.other_phones, ...analysis.discovered.phones]),
      ];
      company.social_links = [
        ...new Set([
          ...company.social_links,
          ...analysis.discovered.socialLinks,
        ]),
      ];
      company.updated_at = now();
    });
    if (analysis.decision !== "eligible") {
      await store.mutate((db) => {
        const op = db.operations.find((item) => item.id === operationId)!,
          link = db.operationCompanies.find(
            (item) => item.id === prepared.linkId,
          )!;
        op.analyzed_count++;
        if (analysis.decision !== "analysis_inconclusive") op.discarded_count++;
        link.score = analysis.score;
        link.status = analysis.decision;
        link.discard_reason =
          "reason" in analysis.evidence
            ? String(analysis.evidence.reason)
            : "Empresa já possui presença digital suficiente";
        link.updated_at = now();
        db.events.push(
          event(
            op.organization_id,
            operationId,
            "company_discarded",
            { company: prepared.company.name, reason: link.discard_reason },
            link.id,
          ),
        );
      });
      return;
    }
    if(report){
      await store.mutate(db=>{
        const op=db.operations.find(x=>x.id===operationId)!,link=db.operationCompanies.find(x=>x.id===prepared.linkId)!;
        op.analyzed_count++;link.score=analysis.score;link.status="analysis_ready";link.discard_reason=null;link.updated_at=now();
        db.events.push(event(op.organization_id,operationId,"advanced_analysis_ready_for_action",{},link.id));
      });
      return;
    }
    await store.mutate(db=>{
      db.operations.find(x=>x.id===operationId)!.analyzed_count++;
      db.operationCompanies.find(x=>x.id===prepared.linkId)!.score=analysis.score;
    });
    await generateAndDeliver(operationId, prepared, integration);

  } catch (error) {
    await store.mutate((db) => {
      const link = db.operationCompanies.find(
          (item) => item.id === prepared.linkId,
        ),
        op = db.operations.find((item) => item.id === operationId);
      if (link && op) {
        link.status = "failed";
        link.discard_reason =
          error instanceof Error ? error.message : String(error);
        link.updated_at = now();
        db.events.push(
          event(
            op.organization_id,
            operationId,
            "company_failed",
            { error: link.discard_reason },
            link.id,
          ),
        );
      }
    });
  }
}

async function generateAndDeliver(operationId:string,prepared:{company:Company;linkId:string;candidate:SearchCandidate},integration:IntegrationSettings,siteOnly=false) {
  const candidate=prepared.candidate;
    await store.mutate((db) => {
      const op = db.operations.find((item) => item.id === operationId)!,
        link = db.operationCompanies.find(
          (item) => item.id === prepared.linkId,
        )!;

      op.current_stage = "Gerando e publicando site";

      link.status = "generating";
      link.updated_at = now();
    });
    const existing = store.snapshot().operationCompanies.find(x=>x.id===prepared.linkId)!.generated_site_url;
    const site = existing ? {url:existing} : await createSite(candidate, integration, async usage => {
      await store.mutate(db => {
        const link = db.operationCompanies.find(item => item.id === prepared.linkId)!;
        link.site_generation_usage = usage;
        link.updated_at = now();
        db.events.push(event(link.organization_id, operationId, "site_generation_usage_recorded", {model: usage.model, total_tokens: usage.total_tokens, estimated_cost_usd: usage.estimated_cost_usd}, link.id));
      });
    },recentSiteDesigns(store.snapshot().operationCompanies,prepared.company.organization_id,prepared.linkId)),
      currentOperation = store
        .snapshot()
        .operations.find((item) => item.id === operationId)!;
    const content = message(
      currentOperation.message_template,
      prepared.company,
      site.url,
    );
    await store.mutate(db=>{
      const op=db.operations.find(x=>x.id===operationId)!,link=db.operationCompanies.find(x=>x.id===prepared.linkId)!;
      if(!existing)op.generated_count++;
      link.generated_site_url=site.url;link.updated_at=now();
      if(siteOnly){link.status="site_created";link.final_message=null;db.events.push(event(op.organization_id,operationId,"site_created_without_outreach",{},link.id));}
    });
    const latest=store.snapshot();
    if(latest.operations.find(x=>x.id===operationId)?.archived_at||latest.companies.find(x=>x.id===prepared.company.id)?.archived_at)throw new Error("Empresa ou operação arquivada durante o processamento");
    if(siteOnly)return;
    if (currentOperation.approval_mode === "automatic") {
      await waitForAutomaticSendInterval(() => {
        const history = store.snapshot();
        const settings = history.integrations.find(item => item.organization_id === currentOperation.organization_id);
        return {history, organizationId: currentOperation.organization_id, seconds: settings?.automatic_send_interval_seconds ?? 0};
      }, async remainingMs => {
        await store.mutate(db => {
          const op = db.operations.find(item => item.id === operationId)!;
          op.current_stage = "Aguardando intervalo entre envios automáticos";
          op.updated_at = now();
          db.events.push(event(op.organization_id, operationId, "automatic_send_wait", {remaining_ms: remainingMs}, prepared.linkId));
        });
      });
    }
    await store.mutate(async (db) => {
      const op = db.operations.find((item) => item.id === operationId)!,
        link = db.operationCompanies.find(
          (item) => item.id === prepared.linkId,
        )!,
        company = db.companies.find((item) => item.id === prepared.company.id)!;

      if(op.archived_at||company.archived_at)throw new Error("Empresa ou operação arquivada durante o processamento");
      link.final_message = content;
      op.current_stage =
        op.approval_mode === "human_review"
          ? "Preparando mensagem para aprovação"
          : "Enviando mensagem";
      const timestamp = now(),
        record: Message = {
          id: id(),
          organization_id: op.organization_id,
          operation_company_id: link.id,
          recipient: company.phone || "",
          delivered_to: null,
          test_mode: false,
          content,
          status:
            op.approval_mode === "human_review"
              ? "pending_approval"
              : "sending",
          approved_by: null,
          approved_at: null,
          provider_message_id: null,
          sent_at: null,
          error_message: null,
          created_at: timestamp,
          updated_at: timestamp,
        };
      db.messages.push(record);
      if (op.approval_mode === "human_review") {
        link.status = "awaiting_approval";
      } else {
        const sent = await sendWhatsApp(record.recipient, content, integration);
        record.provider_message_id = sent.providerMessageId;
        record.delivered_to = sent.actualRecipient;
        record.test_mode = sent.redirected;
        record.status = "sent";
        record.sent_at = now();
        record.updated_at = now();
        link.status = "sent";
        company.prospected_at = now();
        company.prospected_operation_id = operationId;
        op.sent_count++;
      }
      link.updated_at = now();
      db.events.push(
        event(
          op.organization_id,
          operationId,
          "company_processed",
          {
            company: company.name,
            status: link.status,
            test_mode: record.test_mode,
            delivered_to: record.delivered_to,
          },
          link.id,
        ),
      );
    });
}

export async function processManualSiteAction(linkId:string) {
 const snapshot=store.snapshot(),link=snapshot.operationCompanies.find(x=>x.id===linkId);
 if(!link||link.status!=="site_action_queued")return;
 const op=snapshot.operations.find(x=>x.id===link.operation_id)!,company=snapshot.companies.find(x=>x.id===link.company_id)!;
 try {
  if(!link.requested_action||!link.requested_by)throw new Error("Solicitação manual incompleta");
  if(!op||op.archived_at||!company||company.archived_at)throw new Error("Empresa ou operação arquivada");
  const candidate:SearchCandidate={name:company.name,phone:company.phone,other_phones:company.other_phones,email:company.email,address:company.address,city:company.city||op.city,category:company.category||op.niche,website:company.website,maps_url:company.maps_url,social_links:company.social_links,source_id:company.source_id,raw_data:company.raw_data};
  await generateAndDeliver(op.id,{company,linkId,candidate},integrationFor(op),link.requested_action==="site_only");
 }catch(error){await store.mutate(db=>{const target=db.operationCompanies.find(x=>x.id===linkId)!;target.status="failed";target.discard_reason=error instanceof Error?error.message:"Falha na criação manual";target.updated_at=now();if(op)db.events.push(event(op.organization_id,op.id,"manual_site_action_failed",{error:target.discard_reason},linkId));});}
 if(!op)return;
 await store.mutate(db=>{
  const target=db.operations.find(x=>x.id===op.id)!;
  const ids=new Set(db.operationCompanies.filter(x=>x.operation_id===op.id).map(x=>x.id));
  const pending=db.messages.some(x=>ids.has(x.operation_company_id)&&x.status==="pending_approval");
  target.status=pending?"awaiting_approval":"completed";target.current_stage=pending?"Aguardando aprovação das mensagens":"Operação concluída";target.finished_at=pending?null:now();target.updated_at=now();target.current_company_id=null;target.current_company_name=null;
 });
}

export function startWorker() {
  const timer = setInterval(() => void processNext(), config.workerPollMs);
  timer.unref();
  void processNext();
  return timer;
}
