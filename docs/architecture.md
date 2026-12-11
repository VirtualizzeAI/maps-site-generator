# Arquitetura do Virtualizze Prospector

## Aplicações

- `frontend/`: Next.js e TypeScript, preparado para a Vercel.
- `backend/`: Fastify e TypeScript, preparado para a VPS.
- Cada pasta possui seu próprio `package.json`, dependências e deploy.

## Backend

Um único processo Node.js executa:

- API HTTP;
- autenticação e controle de usuários;
- worker das operações;
- verificação das operações agendadas;
  - persistência PostgreSQL no Supabase;
- hospedagem dos sites gerados no modo de teste.

O Supabase Auth emite as sessões, mas toda autorização por organização e função continua sendo validada pela API. O frontend não acessa diretamente as tabelas. A primeira versão mantém um cache em memória sincronizado com PostgreSQL e deve executar em uma única instância do backend.

## Fluxo da operação

1. O usuário cria ou agenda uma operação.
2. O worker busca empresas pelo nicho e cidade.
3. As identidades fortes são normalizadas e comparadas com o histórico.
4. Empresas presentes em operações anteriores são bloqueadas.
5. A presença digital é analisada além do campo `website` da busca.
6. O site é gerado e publicado.
7. A mensagem recebe o nome da empresa e a URL gerada.
8. O envio acontece automaticamente ou aguarda aprovação humana.

Na interface de acompanhamento, cada empresa é exibida em uma única etapa: lista de empresas, criando site, aguardando aprovação humana, enviado ou descartado. Bloqueios, falhas e descartes por presença digital são consolidados na etapa descartado, mantendo o motivo no cartão.

## Histórico e arquivamento

- Cada empresa preserva dados de contato, endereço, links, primeira pesquisa e operações relacionadas.
- Contatos públicos encontrados no site original durante a análise são incorporados ao cadastro.
- Operações e empresas são arquivadas, não removidas definitivamente.
- O arquivamento é permitido apenas para administradores e mantém a deduplicação ativa.

## Modos de integração

- `mock`: executa o fluxo completo localmente sem cobranças ou mensagens reais.
- `real`: utiliza Serper, OpenAI, Vercel e Evolution API.

## Laboratório de geração de sites

O módulo `/site-lab` acessa somente endpoints autenticados da API própria. Testes e artefatos ficam em tabelas próprias do PostgreSQL, fora do cache operacional, com parâmetros preservados, consumo acumulado e arquivos carregados sob demanda. Um worker do laboratório, com concorrência 1, roda no mesmo processo em paralelo ao worker operacional. Cada organização admite uma geração ativa; chaves idempotentes impedem duplicar chamadas pagas por repetição do POST.

O motor compartilhado `generateSiteDraft` retorna HTML e assets sem publicação ou contatos. O fluxo operacional `createSite` publica normalmente; o laboratório persiste o pacote e fornece HTML autocontido para iframe isolado, sem expor URL pública, scripts ativos ou credenciais. Custos experimentais são contabilizados separadamente das operações.
