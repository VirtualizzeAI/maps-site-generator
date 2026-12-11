# Backend Node.js + TypeScript

## Laboratório de sites

Aplique `supabase/migrations/202612110001_site_lab.sql` antes do deploy. O módulo usa tabelas próprias `site_lab_tests` e `site_lab_artifacts`, com RLS e sem acesso direto do navegador. HTML e assets não entram no cache global de operações nem no diretório público de sites.

- `POST /api/v1/site-lab/tests`: organização, request_id UUID, nome fictício, nicho, cidade opcional, modelo e prompt (20–20.000 caracteres). Administradores/operadores. Repetir request_id com mesmos dados retorna o teste existente; dados diferentes ou outra geração ativa na organização retornam 409.
- `GET /api/v1/site-lab/tests?organization_id=...&offset=0`: 20 registros por página, total de registros/custo e quantidade sem preço. Custos exclusivos do laboratório.
- `GET /api/v1/site-lab/tests/:id`: snapshot, status, consumo por etapa e instruções efetivas do HTML.
- `GET /api/v1/site-lab/tests/:id/preview`: após conclusão, HTML com imagens/fontes incorporadas para srcDoc, privado/no-store e sujeito à mesma autorização.

O worker do laboratório (um teste global por vez) é independente do worker de prospecções no mesmo processo. Lê as chaves atuais da organização, mas usa modelo/prompt copiados na criação do teste. Memória visual limitada a cinco testes concluídos da própria organização. Não chama busca, publicação ou envio. Consumo é gravado antes da validação, e falhas não repetem IA automaticamente. Reinício preserva fila e transforma testes em andamento em falhas recuperáveis por nova tentativa explícita, mantendo uso já salvo. Uma falha de transporte pode ter cobrança no provedor sem uso retornado.

`generateSiteDraft` concentra o mesmo gerador usado por `createSite`; o último mantém gravação/publicação operacional. O laboratório guarda o resultado em PostgreSQL. Prévia usa sandbox sem permissões e CSP, remove scripts/eventos/links externos/frames/redirecionamentos e resolve âncoras em `about:srcdoc`; veja [referência de iframe/srcdoc](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe). JavaScript gerado não roda na prévia. Dados oficiais e históricos operacionais não são alterados.

## Geração autônoma de sites e imagens

Cada site real passa por quatro chamadas: direção de arte individual em JSON com o modelo da organização, duas fotografias editoriais com GPT-Image-2.6 Flare e montagem do HTML com o modelo da organização. A direção de arte define conceito, nome de marca, manchete, paleta coerente, composição, par de fontes e briefs fotográficos próprios a partir da empresa/segmento/preferências. A semente orienta uma exploração criativa de composição, sem fixar HTML, paleta ou fotos. As cinco identidades mais recentes da própria organização são enviadas como referência do que evitar, incluindo composições, cores e motivos fotográficos; outros clientes não entram nesse contexto. O prompt salvo continua sendo aplicado. São imagens ilustrativas geradas por IA, identificadas na página; não representam equipe, instalações ou resultados reais. Não há busca/cópia automática de imagens do Google nesta versão.

As duas imagens são convertidas para WebP com Sharp (hero até 1200 px, apoio até 800 px, até 400 KB por arquivo). Fontes WOFF2 licenciadas são incluídas localmente, com OFL. HTML, fotos e fontes são salvos juntos e enviados à Vercel no mesmo deploy, em arquivos separados; não há dependência de Google Fonts ou de banco de imagens no navegador. Modelo de imagens não exige nova chave, mas usa a mesma conta OpenAI e acrescenta custo por geração. Modo mock continua sem chamadas pagas.

Responses de HTML: Standard, até 22.000 tokens/240 s, raciocínio medium em GPTs compatíveis. Direção de arte: até 5.000 tokens/120 s. Cada imagem: uma chamada, qualidade medium, complexidade medium e timeout 240 s. Não há repetição paga automática. Recusa de acesso/erro de imagem interrompe a geração sem publicar um site incompleto. Os sites existentes não são refeitos e os fluxos de publicação/envio e deduplicação permanecem.

Consumo acumulado de identidade, imagens e HTML é salvo a cada etapa no JSONB existente, antes de validar a resposta/publicar; preserva custos de falhas posteriores. `steps` guarda modelos/consumo/tarifas individuais; `design` guarda a identidade (versão 4) e `images` a proveniência/dimensões dos assets. A estimativa total soma tarifas próprias do texto e da imagem; informações incompletas continuam sinalizadas como indisponíveis. Não altera tarifas/histórico antigos nem requer migration. O painel permite expandir Consumo por etapa.

`prepareSiteDocument` mantém metadados e LocalBusiness factuais e exige documento completo, h1 único/main. No fluxo real exige header/footer, pelo menos três h2, uso das duas fotos fornecidas e identificação ilustrativa; recusa arquivos inexistentes, imagens externas, CSS/JS externo, @import e iframe. Limites: 180 KB de HTML e 12 KB de JS. Verificações estruturais não garantem beleza, exclusividade absoluta ou métricas de campo. Canonical relativo `/` resolve no alias da página única; não há promessa de ranking/GEO.

Modelo principal mantém o valor salvo na organização (recomendado GPT-6.2 Sol); imagem usa `gpt-image-2.6-flare`. Preços de imagem verificados em 04/12/2026 no [modelo](https://developers.openai.com/api/docs/models/gpt-image-2.6-flare) e contrato da [API de imagens](https://developers.openai.com/api/reference/resources/images/methods/generate). Fontes em [assets/site](assets/site/README.md). Auditoria anterior preservada em [pesquisa de 02/12](../docs/site-generation-research-2026-12-02.md).

API, worker e agendador do Virtualizze Prospector executados no mesmo processo Node.js. Desenvolvimento local com Node.js diretamente e produção na VPS com Docker.

## Desenvolvimento local

```bash
copy .env.example .env
npm install
npm run dev
```

A API fica em `http://localhost:8000` e a documentação de saúde em `http://localhost:8000/health`.

O modo padrão `mock` executa o fluxo completo sem consumir APIs: busca empresas simuladas, analisa, gera sites, publica em `/generated/` e simula o WhatsApp. Os dados são persistidos no PostgreSQL do Supabase.

Configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` e `DATABASE_URL`. Para desenvolvimento local e VPS IPv4, use preferencialmente a conexão **Session pooler** mostrada em **Connect** no painel do Supabase.

## Produção

```bash
npm install
npm run build
npm start
```

Para usar as integrações reais, configure as credenciais e defina `INTEGRATIONS_MODE=real`. Serper, OpenAI, Vercel e a chave da Evolution permanecem exclusivamente no `.env` do backend.

Os sites enviados à Vercel são publicados como produção. Para cada projeto de site gerado, o backend desativa Vercel Authentication com `PATCH /v9/projects/{id}` e `ssoProtection: null`. Antes de liberar o link, verifica o alias sem autenticação, cookies ou bypass e exige HTTP 200. Se a conta recusar a configuração ou o endereço continuar protegido/inacessível, a etapa falha e o link não segue para envio. Isso não altera a proteção do painel nem de outros projetos da conta.

## Modo global de teste do WhatsApp

O envio real usa Evolution Go: `EVOLUTION_URL` é a URL base e `EVOLUTION_API_KEY` aceita a chave da instância ou a chave administrativa. Com a chave administrativa, informe o nome exato da instância no painel ou em `EVOLUTION_INSTANCE`. Após uma recusa de autenticação (401), o backend resolve o token por `GET /instance/all` e envia por `POST /send/text` usando somente a instância escolhida. Com uma chave de instância, o nome é opcional. Não há repetição automática após falhas ambíguas de envio. Chaves e tokens nunca são retornados pela API.

A aprovação usa o texto já salvo; o corpo `{}` é válido. Falhas conhecidas da Go são apresentadas no painel, sem expor a resposta do provedor, e o botão permite nova tentativa. Aprovações concorrentes da mesma mensagem são bloqueadas na única instância do backend.

O modo pode ser alterado pela tela de configurações. Quando ativo, o destinatário é substituído no backend antes da chamada à Evolution API. A mensagem registra separadamente o telefone original, o número que recebeu o envio e se houve redirecionamento.

Também pode ser definido inicialmente no `.env`:

```env
WHATSAPP_TEST_MODE=true
WHATSAPP_TEST_NUMBER=5584999999999
```

Mudanças feitas pela interface ficam salvas no Supabase e são usadas nas próximas mensagens.

## Prompt do agente de sites

Administradores podem editar o prompt em **Configurações → Prompt do agente de sites**, salvá-lo por organização ou restaurar o padrão. O campo aceita de 20 a 20.000 caracteres e as variáveis `{{empresa}}`, `{{segmento}}`, `{{cidade}}`, `{{endereco}}` e `{{whatsapp}}`.

O prompt é enviado como `instructions` na geração real; os dados da empresa também são enviados em `input`, mesmo sem variáveis. A saída continua sendo um documento HTML completo. O modo `mock` mantém seu template estático. Alterações valem para operações iniciadas após o salvamento e não modificam sites existentes.

A migration `202610230001_site_generation_prompt.sql` adiciona a coluna à tabela `integration_settings`; organizações sem personalização usam o prompt padrão do backend. Aplicar antes de implantar esta versão. A edição usa o endpoint de configurações existente, exige administrador da organização e gera auditoria.

## Edição de mensagens para aprovação

Administradores e operadores podem editar mensagens com status `pending_approval` em **Aprovações → Editar mensagem**. Salvar atualiza o texto da mensagem e o histórico da empresa, gera auditoria e mantém a aprovação pendente, sem chamar o WhatsApp. A aprovação posterior usa o texto salvo.

O endpoint `PATCH /api/v1/messages/:id` aceita `content` (1 a 4.000 caracteres, preservando parágrafos) e `expected_updated_at`, a versão recebida na listagem. Versões antigas retornam 409, assim como alterações durante envio ou em mensagens já enviadas. Registros arquivados não podem ser editados; destinatário e status não são alteráveis pelo endpoint. O mesmo bloqueio por mensagem protege edição e aprovação na instância única do backend. Não há migration adicional.

## Intervalo entre envios automáticos

Em **Configurações → Intervalo entre envios automáticos**, administradores definem de 0 a 3.600 segundos por organização. Zero mantém o envio assim que o próximo site estiver pronto. O intervalo é contado desde o último envio automático bem-sucedido, inclusive em outra operação; tempo de análise e geração já decorrido conta nesse período. Sem histórico, o primeiro envio não recebe espera adicional. Não há espera após o último envio nem no fluxo de aprovação humana.

Durante a espera, o andamento mostra a etapa correspondente. O worker aguarda fora da fila de mutações e reavalia a configuração a cada segundo, permitindo ajustar/desativar o intervalo enquanto a operação aguarda. A configuração usa `automatic_send_interval_seconds` no endpoint de integrações, com auditoria. Aplicar a migration `202610230002_automatic_send_interval.sql` antes desta versão; o padrão 0 preserva o comportamento anterior.

## Tokens e custo dos sites

Aplicar `supabase/migrations/202610240001_site_generation_usage.sql` antes do deploy. A geração grava `operation_companies.site_generation_usage` assim que a OpenAI responde, antes da validação do HTML/publicação/envio. Salva modelo efetivo, ID da resposta, tokens de entrada, leitura/gravação de cache, saída, raciocínio, total, estimativa USD e tarifas usadas. Falhas posteriores não apagam o consumo. Modo mock registra zero e identifica simulação.

O painel mostra consumo por site, totais da operação e acumulado da organização (incluindo arquivados). Histórico sem dados permanece sem registro; modelos/tarifas não suportados ou uso ausente não recebem custo inventado, e os totais parciais são sinalizados. Não há alteração retroativa de tarifas nem consultas pagas para reconstruir sites antigos. Falhas de rede ou respostas sem uso podem ter cobrança no provedor que o aplicativo não consegue atribuir; o painel não substitui a fatura.

Tarifas Standard verificadas em 24/10/2026 em [GPT-6 Sol](https://developers.openai.com/api/docs/models/gpt-6-sol), [GPT-6.1 Sol](https://developers.openai.com/api/docs/models/gpt-6.1-sol), [GPT-5 Mini](https://developers.openai.com/api/docs/models/gpt-5-mini), [GPT-5](https://developers.openai.com/api/docs/models/gpt-5) e [GPT-4.1 Mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini). O cálculo desconta cache da entrada comum, aplica gravação de cache e inclui raciocínio uma única vez na saída; GPT-6 aplica o multiplicador de contexto longo acima de 272.000 tokens de entrada. Requisições com service tier diferente de Standard não são precificadas. O gerador não solicita cache estendido. Somente custo OpenAI, sem câmbio, impostos, descontos de conta ou outros serviços. Manter a tabela em `src/site-usage.ts` atualizada para gerações futuras. Referência de cálculo: [prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching).

## Cancelamento de envios pendentes

Administradores e operadores podem usar **Aprovações → Cancelar envio**, com confirmação e aviso de resultado. `POST /api/v1/messages/:id/cancel` cancela somente mensagens `pending_approval` da organização, preserva conteúdo/site e gera auditoria `message_cancelled`. Mensagem e vínculo passam a `cancelled`; o item sai da fila e aparece como envio cancelado nos descartados da operação. Não chama Evolution nem marca a empresa como contatada. Canceladas não podem ser editadas ou aprovadas.

O cancelamento compartilha o bloqueio por mensagem com edição/aprovação e é revalidado dentro da gravação. Última pendência conclui somente operações em `awaiting_approval`, sem encerrar processamento ainda ativo. Aplicar `202611160001_cancel_pending_messages.sql` antes do backend para permitir o novo status; nenhum histórico é removido.

## Operações avançadas

Na criação de operações, `analysis_mode` aceita `standard` (padrão, inclusive para clientes antigos) ou `advanced`. `analysis_model` permite `gpt-6-luna`, `gpt-6.1-sol` (padrão avançado) ou `gpt-6-astra`; no modo padrão fica nulo. O modelo é salvo por operação e vale só para a análise, mantendo o modelo de geração de sites nas Configurações. Aplicar `202611170001_advanced_analysis.sql` antes do backend. Operações existentes recebem `standard` sem mudar o fluxo anterior. Deduplicação continua global entre os dois tipos.

A análise avançada usa Responses API + `web_search`, com a mesma chave OpenAI do backend, localização brasileira, até 3 chamadas de ferramentas, 6.000 tokens de saída e timeout de 120 segundos por empresa. Não há repetição paga automática ou fallback para análise padrão em erros. Busca nome/cidade/telefone, compara identidade e diferencia site oficial, diretório e rede social. O backend exige pesquisa concluída, fontes consultadas e correspondência de telefone ou endereço com número, além de confiança informada pelo modelo de pelo menos 80. URLs oficiais sem fonte, conflitos com site do Maps, respostas inválidas, baixa confiança e erros ficam em `analysis_inconclusive`, sem gerar nem enviar. Isso é uma classificação assistida por IA, não comprovação absoluta de ausência de site.

Resultados, justificativas, confiança, sites, fontes e custo ficam em `operation_companies.advanced_analysis` e no histórico da empresa. O detalhe da operação apresenta inconclusivos em seção própria para conferência; as ações manuais por empresa descritas abaixo permitem decidir a geração após a conferência. Sites oficiais identificados são descartados para nova geração. Na operação avançada, empresas elegíveis aguardam escolha por empresa antes de gerar; intervalo e aprovação humana/automática continuam valendo para a abordagem. Sem telefone, mantém o descarte anterior sem chamada paga. Modo mock simula sem serviços pagos.

Uso é salvo antes da interpretação da resposta, preservando gasto em falhas posteriores. Custos da pesquisa/análise aparecem separados da geração do site, por empresa/operação e no acumulado da organização, incluindo arquivados. Estimativa Standard: tokens via tabela congelada e US$ 0,01 por `web_search_call` retornado; uso indisponível é sinalizado como parcial, nunca inventado. Falhas de transporte podem ter cobrança não atribuível localmente. Preços Luna/Sol/Astra e busca verificados em 17/11/2026 em [preços oficiais](https://developers.openai.com/api/docs/pricing); funcionalidades em [busca web](https://developers.openai.com/api/docs/guides/tools-web-search). Atualizações de tarifa valem apenas para novos registros.

## Ações manuais após análise avançada

Aplicar `202611180001_manual_site_actions.sql` antes desta versão. `POST /api/v1/operation-companies/:id/site-action` aceita `{action:"site_only"}` ou `{action:"site_and_outreach"}`, exige administrador/operador da organização e enfileira o pedido; o endpoint não executa geração/envio na requisição HTTP. Permissões e disponibilidade por empresa são retornadas no detalhe da operação. Só aceita operação já processada e vínculos `analysis_ready`, `analysis_inconclusive`, `discarded_site_real` ou `site_created`, sem contato/mensagem anterior ou processamento conflitante no histórico. Empresa sem telefone válido pode receber apenas site, quando tiver análise disponível. Não há repetição de ações concluídas/em andamento nem liberação para bloqueados pelo histórico, enviados ou cancelados.

Worker único prioriza a fila manual persistida, registra autor/pedido e reutiliza a mesma geração/publicação e política de abordagem do fluxo anterior. `site_only` não cria mensagem e termina em `site_created`; a abordagem posterior reaproveita a URL sem nova geração/custo. `site_and_outreach` respeita `human_review` ou `automatic`, modo de teste e intervalo; não altera o destinatário salvo. Escolher ação manual pode superar o resultado da IA (incluindo site próprio identificado), mas preserva análise e deduplicação, com auditoria. Aprovações paralelas não concluem uma operação que ainda gera sites. URL e uso são persistidos antes da mensagem, inclusive se o provedor de envio falhar. Falhas não são repetidas automaticamente, pois um envio pode ter resultado ambíguo. Se o processo cair após iniciar a geração/envio, o registro exige conferência, sem repetição automática.
## Prospecção web

O módulo independente usa OpenAI Responses + `web_search` para descobrir empresas por nicho/cidade e pesquisar dados públicos. Não usa Maps/Serper, não gera sites e não envia mensagens. Usa a chave OpenAI já configurada, sem novas variáveis de ambiente.

- `POST /api/v1/prospecting/operations`: organização, nicho, cidade, quantidade de 1 a 30, `collect_linkedin`, `collect_contacts` (ao menos um verdadeiro) e modelo existente. Administradores/operadores.
- `GET /api/v1/prospecting/operations?organization_id=...`: histórico e totais.
- `GET /api/v1/prospecting/operations/:id`: resultados, relatório, fontes e consumo. Leitura por membros da própria organização.

Aplique `supabase/migrations/202611220001_web_prospecting.sql` antes de atualizar o backend. Dados ficam em `prospecting_operations` e `prospecting_results`, com RLS e acesso pelo backend. O worker único compartilha a fila com as operações de sites por ordem de criação. Repetições são removidas dentro da pesquisa, sem alterar o histórico de deduplicação/abordagem dos sites.

Cada requisição limita ferramentas a 6 chamadas, saída a 10.000 tokens e duração a 180 segundos. Consumo da descoberta e de cada empresa é salvo antes de interpretar a resposta. Falhas preservam custos já registrados; não há repetição automática nem retomada de pesquisas interrompidas por reinício. Modo mock mantém o mesmo contrato com zero consumo. Perfis/contatos exigem URLs nas fontes retornadas pela ferramenta; vínculo/cargo incerto fica identificado e dados não encontrados ficam vazios.

## CRM da prospecção web

Aplicar `202611220002_prospecting_crm.sql` antes do backend. Prefixo `/api/v1/prospecting/crm`:

- `GET/POST /boards`, `GET/PATCH/DELETE /boards/:id`: listar/criar/detalhar/renomear/excluir quadros. POST recebe `organization_id` e `name`; cria quatro etapas editáveis. GET list exige organização na query e inclui etapas/contadores.
- `POST /boards/:id/stages`, `PATCH/DELETE /stages/:id`: criar, editar nome/posição e excluir etapas. DELETE de etapa ocupada exige `destination_stage_id` do mesmo quadro, transferindo cartões antes de ocultar a etapa.
- `POST /cards`: recebe `board_id`, `stage_id`, `result_id`; organização e identidade são resolvidas no servidor. Bloqueia empresa ativa repetida por quadro, mesmo vinda de outra pesquisa com a mesma chave nome/cidade.
- `PATCH /cards/:id`: recebe `stage_id` e `expected_stage_id`; recusa conflitos de movimentação. `DELETE /cards/:id` remove do quadro preservando a pesquisa.

Leitura por membros; alterações por administradores/operadores. Validação de organização e estado é repetida dentro da gravação serializada. Quadros, etapas e cartões têm exclusão lógica, referências compostas por organização e auditoria. Detalhe do quadro incorpora os resultados/relatórios originais e suas opções de pesquisa; não chama integrações de pesquisa, geração ou WhatsApp. RLS bloqueia acesso direto do navegador.

## Pesquisa focada e enriquecimento

Novas pesquisas priorizam site, Instagram/Facebook e LinkedIn, com consultas condicionais ao CNPJ/QSA e a sócios/fundadores identificados. Não aumenta os limites de requisição nem adiciona provedor/API cadastral: tudo continua pela pesquisa web da IA. Fontes de prefeitura/legislativo/documentos genéricos são descartadas na interpretação, mantendo Receita/REDESIM para cadastro; o relatório exibe só fontes dos campos aceitos. Links cadastrais e médicos preservam query de identidade, removendo apenas rastreamento.

`ProspectingReport` aceita `research_version:2`, `registration` (CNPJ validado, razão social, situação, endereço, QSA, telefones/e-mails comerciais com fonte) e `founders` (sócios/fundadores com evidência, perfis e contatos profissionais, registros médicos com número/UF/fonte e grau de confirmação). Não exige LinkedIn para um fundador identificado no site. Sócio exige presença no QSA aceito; QSA sozinho não comprova fundador. Contatos pessoais/privados são excluídos; vínculo incerto não recebe contatos/CRM. Busca oficial de CRM exige identidade correspondente, UF válida e fonte individual; divulgação em site profissional é preservada com indicação de ausência de confirmação pelo conselho.

Os checkboxes existentes continuam limitando coleta e retorno. Campos são persistidos no JSONB atual, sem migration; relatórios antigos não são recalculados. CNPJ usa módulo 11/ASCII-48 conforme [documentação Receita Federal](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/documentos-tecnicos/cnpj). Referências: [consulta CNPJ/QSA](https://www.gov.br/pt-br/servicos/consultar-cadastro-nacional-de-pessoas-juridicas) e [busca de médicos CFM](https://portal.cfm.org.br/busca-medicos). Ausência na pesquisa não comprova ausência de CNPJ/registro profissional.

## Prompt da prospecção por organização

Aplicar `202611230001_prospecting_prompt.sql` antes do backend. `GET /api/v1/integrations` retorna `prospecting_prompt` efetivo e `default_prospecting_prompt`. `PUT` aceita atualização parcial `{prospecting_prompt:"..."}`, de 20 a 20.000 caracteres, apenas por administrador da organização; auditoria registra o campo alterado. Campo nulo usa `DEFAULT_PROSPECTING_PROMPT`. Restaurar significa salvar o texto padrão, sem disparar pesquisa.

A estratégia é aplicada tanto à descoberta quanto à análise detalhada, mantendo instruções da etapa/grupos/contrato, validação das evidências e orçamento existente. O worker lê as configurações ao iniciar a operação; não recalcula históricos. Padrão orienta variações de CNPJ/razão social/nome completo, fontes cadastrais alternativas e Instagram sem dependência de LinkedIn. CNPJ comprovado no site não depende de localizar o QSA; qualificação de sócio no cadastro não exige confirmação redundante no site institucional. Não atribui participação/perfil sem evidências.

## Direção e movimento dos sites v5

`site-design-playbook.ts` orienta identidade/roteiro/HTML inclusive com prompt personalizado. `site-motion.ts` fornece animações locais por atributos declarativos, sem JS do modelo. O mesmo motor é reinserido na prévia do laboratório com nonce CSP novo e origem opaca. Novas identidades e testes registram versão 5, mantendo custos e snapshots antigos. Contrato, fontes, validação visual e limites em [pesquisa de design](../docs/site-design-research.md).
