# Frontend

**Laboratório de sites** (`/site-lab`) testa o mesmo gerador com nome fictício, nicho, cidade opcional, modelo e prompt editável. Oferece prévia isolada (desktop 1440 px/celular 375 px, com ajuste à área disponível e Ampliar), histórico paginado e auditoria com autor/data/custo/prompt usado e instruções completas do HTML. Reutilizar dados preenche o formulário para outra geração; não altera as configurações oficiais. Um teste por organização pode ficar ativo; os demais perfis consultam sem gerar. Cada teste real consome IA, inclusive imagens. Não inicia prospecção, publicação ou mensagens. Scripts e links externos ficam desativados na prévia.

O menu **Prospecção de sites** reúne o fluxo de geração de sites. **Nova operação**, no cabeçalho, abre um modal compacto para escolher **Prospecção de sites** ou **Prospecção web** e então preencher o formulário correspondente. A seleção não inicia pesquisas. Administradores/operadores podem criar; visualizadores apenas consultam. O botão **Nova prospecção** da página web reutiliza o mesmo formulário.

Em **Configurações → Integrações e sites**, o seletor de geração mostra modelos, indicação de custo/uso e tarifas Standard verificadas. Mantém identificador personalizado e preserva prompt, intervalo e demais opções ao trocar o modelo. O modelo da pesquisa continua definido em cada operação. Cada geração real cria uma identidade visual própria, gera duas imagens ilustrativas por IA e monta o HTML com o prompt salvo e requisitos de SEO/performance. Fotos e fontes são publicadas junto do site. O custo total inclui identidade, imagens e HTML, com detalhes em **Consumo por etapa**; registros antigos continuam compatíveis. Novas gerações não refazem sites existentes. Comparação em [pesquisa de modelos](../docs/site-generation-research-2026-12-02.md).

Interface Next.js do Virtualizze Prospector, organizada em `src/` por responsabilidade e domínio.

```text
src/
├── app/          # rotas e layouts Next.js
├── components/   # componentes visuais reutilizáveis
├── features/     # funcionalidades do produto
├── services/     # clientes compartilhados
├── lib/          # utilitários
└── styles/       # estilos globais e vendor
```

## Desenvolvimento

```bash
npm install
cp .env.example .env.local
npm run dev
```

## Deploy na Vercel

1. Importe o repositório na Vercel.
2. Defina **Root Directory** como `frontend`.
3. Use o framework **Next.js** e mantenha o diretório de saída padrão do framework.
4. Cadastre `NEXT_PUBLIC_API_URL` em **Settings → Environment Variables**, no ambiente **Production**, com a URL HTTPS pública do backend. Exemplo: `https://api.seudominio.com` (substitua pelo domínio real, sem `/api/v1`). Para deploys de Preview, configure também essa variável no ambiente **Preview**, apontando para o backend adequado.
5. Publique. O arquivo `vercel.json` executa lint e build em cada deploy.

O build na Vercel recusa uma URL ausente, inválida, sem HTTPS ou de loopback. A variável é pública: nunca inclua tokens, senhas ou chaves nela. Alterações em `NEXT_PUBLIC_API_URL` exigem novo deploy, pois o Next.js incorpora o valor ao JavaScript durante o build.

### Preparar o backend

O backend precisa estar acessível publicamente por HTTPS e conectado ao Supabase. Um backend disponível apenas em `localhost:8000` não atende o painel publicado.

No ambiente do backend, configure:

```env
FRONTEND_URL=https://seu-painel.vercel.app
PUBLIC_API_URL=https://api.seudominio.com
```

Substitua pelos domínios reais. `FRONTEND_URL` deve corresponder exatamente à origem do painel, sem barra final ou caminho, para liberar o CORS. Reinicie o backend após alterar seu ambiente. A configuração atual permite uma origem por vez; para testar Preview, use um backend com `FRONTEND_URL` correspondente à origem desse Preview.

Mantenha `DATABASE_URL`, as chaves do Supabase e as credenciais das integrações exclusivamente no backend.

### Validar após publicar

1. Abra `https://api.seudominio.com/health` e confirme a resposta de saúde do backend.
2. Abra o domínio do painel, faça login e confira o carregamento de empresas e operações.
3. Acesse diretamente uma rota como `/operations/<id existente>` e recarregue a página para confirmar sua abertura.
4. Se houver erro de rede, confira no navegador a URL da API, HTTPS e a origem permitida pelo CORS do backend.

Referências: [projetos em monorepositórios na Vercel](https://vercel.com/docs/monorepos) e [variáveis de ambiente do Next.js](https://nextjs.org/docs/app/guides/environment-variables).

O navegador usa o token de autenticação emitido pela API Fastify e chama o backend Node.js pela URL configurada em `NEXT_PUBLIC_API_URL`. Nesta fase, o frontend não acessa Supabase nem qualquer banco diretamente.

## Confirmação de ações

O layout inclui `ActionNotifications`, com notificações compactas no canto superior direito, usando Radix Toast. Os handlers de ações explícitas usam `useActionNotification` para informar sucesso ou erro com mensagem contextual. Não registrar notificações nos métodos compartilhados de leitura ou no polling, para evitar interrupções repetidas. As notificações permanecem durante navegação, não bloqueiam a tela nem movem o foco e informam falhas parciais de arquivamento em lote. Sucesso fecha após 5 segundos e erro após 8 segundos; passar o mouse ou focar a área pausa o tempo. Cada notificação pode ser fechada pelo X, e múltiplos resultados são empilhados. O layout se adapta à largura do celular e mantém anúncio acessível por leitor de tela.

## Operação avançada

**Nova operação → Prospecção de sites → Tipo de operação** mantém Padrão como opção inicial. Avançada habilita o seletor Luna (mais econômico), Sol (equilíbrio recomendado) e Astra (mais potente e caro), com referência de preços e explicação do custo da busca. O modelo vale só para a análise. A lista identifica tipo/modelo e o detalhe mostra fontes, motivos, confiança da IA, custo separado e uma seção de análises inconclusivas para conferência, sem geração/envio desses casos. O histórico da empresa mantém as evidências e o painel exibe o acumulado das análises avançadas.

## Modal de análise e criação por empresa

No Kanban e em Análises inconclusivas, cartões avançados mostram só os dados da empresa, resultado/modelo/confiança e **Análise completa**, que abre um modal com todas as evidências e custos. **Criar site** publica sem preparar mensagem; **Criar e abordar** também prepara a abordagem, respeitando o modo da operação. As duas ações pedem confirmação e mostram resultado por notificação lateral. Ficam disponíveis somente quando autorizadas pela API. Resultados elegíveis de operações avançadas agora aguardam essa escolha por empresa; a operação padrão continua como antes. Sites sem abordagem ficam em seção própria, com opção de abordar depois usando a mesma URL.

## Lista de empresas e detalhes

Empresas usa linhas em lista responsiva, com nome, segmento/cidade, telefone, **Site gerado** e **Detalhes**. O link principal procura o último vínculo com URL publicada, ignorando operações posteriores sem site; todos os sites continuam acessíveis no histórico. Sem URL publicada, mostra Sem site gerado. Operações, análises completas, fontes, custos e demais contatos ficam no modal de detalhes da empresa, sem abrir um segundo modal para consultar a análise. Seleção, arquivamento individual/em lote e permissões são preservados.
## Prospecção web

Menu **Prospecção web**, também disponível em `/prospecting`: criação por nicho/cidade com checkboxes **LinkedIn e responsáveis** e **Redes sociais e telefones**, modelo e quantidade. Permite um ou ambos os grupos; site existente, endereço e análise rápida são pesquisados sempre. Não gera sites nem envia mensagens.

Histórico e resultados atualizam automaticamente pela API própria. Cada empresa abre um modal com fontes, perfis profissionais/cargos/evidências e indicação de vínculo incerto, além dos contatos selecionados e consumo. Administradores/operadores criam; visualizadores consultam. A interface trata vazio, carregamento, erro, validação e confirma criação por notificação compacta.

Operações abrem `/prospecting/operations/[id]`, com **Informações** (opções, datas, progresso e consumo) e **Resultado** (lista existente). **Adicionar ao kanban** abre seleção de quadro/etapa; erros preservam a escolha para nova tentativa.

**CRM prospecção** (`/prospecting/crm`) permite criar/editar/excluir kanbans e etapas, ordenar etapas e mover empresas por arrastar o ícone com mouse/toque ou pelo botão **Mover etapa**. Cartões mostram análise, site existente e operação de origem. Exclusões pedem confirmação; etapas ocupadas exigem destino para preservar empresas. Movimentos e formulários mostram sucesso/erro por notificações pequenas. Visualizadores consultam sem controles de alteração. Nenhuma ação do CRM inicia geração, pesquisa ou envio.

Novos relatórios incluem **CNPJ e dados cadastrais** e **Sócios e fundadores · pesquisa profissional**, com fontes por campo, contatos cadastrais separados dos profissionais individuais e CRM médico com número/UF. A interface distingue fonte do conselho e registro apenas divulgado em página profissional; dados não encontrados não significam ausência de registro. Seleção de grupos limita as seções. Mesma visualização no modal da operação e do kanban; relatórios antigos continuam acessíveis. **Fontes utilizadas** reúne somente evidências dos dados aceitos nas novas pesquisas. Não há reprocessamento automático do histórico.

**Configurações → Prospecção web** (`/settings`) tem editor do prompt, contador, restauração e salvamento separado das integrações/sites. Apenas administradores alteram; demais perfis consultam. Troca de abas preserva rascunhos; restauração só preenche o editor até confirmar Salvar prompt. Atualização parcial não muda credenciais, Evolution ou modo de teste. Pesquisas já iniciadas/resultados anteriores não são refeitos.

Menus laterais usam navegação com rolagem própria, cabeçalho e cartão de usuário sem sobreposição; mantém Configurações acessível em telas curtas, menu recolhido e celular. O detalhe de operações de sites também aponta Configurações para `/settings`.

No laboratório, a prévia executa apenas o motor de rolagem fornecido pelo backend, em iframe `sandbox="allow-scripts"` sem `allow-same-origin`. Contatos externos continuam desativados. A auditoria de consumo permite expandir assinatura visual, coreografia e roteiro de cada geração v5.
