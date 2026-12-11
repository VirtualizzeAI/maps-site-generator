# Direção de arte e movimento do gerador v5

Pesquisa: 11 de dezembro de 2026. Escopo: melhorar o gerador autônomo compartilhado entre operações e laboratório; não refazer sites já publicados.

## Diagnóstico

Os dois testes mais recentes de Clínica Vida Plena tinham paletas diferentes, mas usavam o mesmo conteúdo de dúvidas/primeira conversa, retratos sem relação forte com a atividade e blocos equivalentes. O contrato anterior fixava quatro momentos quase sempre ligados ao contato, uma faixa estreita de tamanhos de título e animações opcionais. A prévia removia todos os scripts e não permitia observar efeitos de rolagem.

## Referências e decisão

- [Higgsfield Website Builder](https://higgsfield.ai/skills/website): a referência pública apresenta sites com identidade, capítulos e filmes ligados ao progresso da rolagem. O plugin existe no diretório, mas não está conectado nesta sessão. Usado como referência de direção e narrativa; não integra o provedor, nem gera vídeos ou copia seus sites/skill proprietária.
- [Awwwards Web Design, skill MIT de Owenisas](https://github.com/owenisas/awwwards-web-design/blob/main/skills/awwwards-web-design/SKILL.md): consultados processo de briefing, assinatura, roteiro, sistema, movimento e revisão; priorizados conteúdo específico, composição reconhecível parada, alternância de ritmo e conteúdo visível sem JS. Os dados de prêmios apresentados pelo autor não são uma certificação deste produto. Playbook e motor desta aplicação são implementação própria; não foram copiados scripts/receitas nem executados instaladores da referência.
- [web.dev: animações com desempenho](https://web.dev/articles/animations-guide): priorizar transform/opacity e limitar trabalho de layout e efeitos caros.
- [NN/g: finalidade do movimento em UX](https://www.nngroup.com/articles/animation-purpose-ux/): movimento orienta, indica estados e responde à interação; animações não devem competir continuamente com o conteúdo.

Não basta instalar uma skill no editor: o backend chama a API do modelo diretamente. Por isso, `site-design-playbook.ts` é parte das instruções de produção de identidade/HTML, inclusive quando há prompt personalizado salvo.

## Implementação

- Identidade v5 exige assinatura visual, coreografia e 4–6 capítulos com propósito/composição. As cinco identidades recentes da organização continuam disponíveis para evitar repetição. O modelo escolhido permanece o mesmo; briefing tem teto de 7.000 tokens, sem nova chamada de revisão, repetição paga automática ou novo provedor.
- O playbook separa informação conhecida de conteúdo editorial do nicho. Não inventa serviços, resultados, equipe, autoridade ou contatos; omite campos ausentes e impede avisos de implementação como copy. Não atribui fotos ilustrativas à empresa. Dois briefs fotográficos complementares substituem a orientação de usar objetos neutros em qualquer nicho.
- Motor próprio pequeno, sem dependências/CDN, aplica entradas visíveis por padrão, imagem acompanhando a rolagem, hover dentro do recorte, capítulo ativo, estado do cabeçalho e progresso opcional da cena. Máximo de oito imagens/cenas, 40 entradas, leituras de layout agrupadas e apenas um frame pendente por evento; sem loop de renderização ocioso, scroll hijack, navegação externa, armazenamento ou acesso ao frame pai. Não usa vídeo, WebGL ou falsas sequências de imagens.
- Entrada não afeta h1/ancestrais do h1, cabeçalho ou conteúdo já visível no boot. Sem estados CSS invisíveis aguardando observer. Animações são canceladas quando a aba fica oculta e na troca ao modo de movimento reduzido; rolagem, foco e âncoras permanecem nativos. A fotografia pode ser estática em qualquer fallback.
- A entrega real exige atributos de entrada, imagem de rolagem, hover e navegação para destinos válidos; soma motor ao orçamento de JS de 12 KB. Esses testes são estruturais, não uma nota visual automática.
- Laboratório remove scripts, eventos e links externos do HTML recebido. Apenas o motor fixo do backend recebe nonce criptográfico novo na CSP de cada resposta. Iframe usa `allow-scripts`, sem `allow-same-origin`, formulários/popups/navegação de topo; origem opaca, sem rede via script nem acesso à sessão da plataforma. Scripts arbitrários do modelo continuam desativados. Mesma coreografia local do site publicado, com contatos externos desativados na prévia.
- Auditoria exibe assinatura, coreografia e roteiro dentro do modal/aba de consumo existentes. Custos e imagens continuam registrados nos mesmos snapshots; registros anteriores são lidos sem migração ou recálculo. Novos testes recebem engine_version 5; testes antigos permanecem com a versão original.

## Validação e limites

Validação realizada:

- 174 testes em 25 arquivos e build do backend; lint e build do frontend.
- Navegador com APIs simuladas verificou criação/progresso/falha/repetição, custo/roteiro expandido, histórico, reuso, perfil visualizador, prévia e expansão 1440/375 e interface em 320/375 px.
- Harness de navegador com HTML hostil verificou que apenas o runtime confiável executa, frame não acessa parent/storage, âncoras funcionam em about:srcdoc e pan, entradas, hover, cabeçalho e capítulo ativo respondem. A troca de movimento reduzido cancela as animações sem recarregar.
- Três gerações pagas de nomes fictícios persistidas no laboratório, modelo GPT-6.2 Sol: Clínica Vida Plena inicial (US$ 0,171685), Brasa Barbearia (US$ 0,176911) e Clínica Vida Plena com contrato final (US$ 0,174444). Total US$ 0,523040, incluindo identidade, duas imagens e HTML. Nenhuma prospecção, publicação ou mensagem criada. Os dois primeiros testes revelaram um formulário de cópia de pedido, removido do contrato para gerações futuras; seus snapshots originais foram preservados.
- Revisão visual de composições de clínica/barbearia em desktop/mobile. Navegador verificou 320/375/768/1440 px: sem overflow, erro JS, asset quebrado, requisição externa ou violação WCAG detectada pelo axe nos exemplos auditados. Depois de percorrer a página, imagens lazy são carregadas e estados de rolagem podem ser examinados. Sem JS e com movimento reduzido, texto e imagens mantêm a composição; nenhuma animação fica em execução sob reduce. Esses testes não são prova de acessibilidade integral nem medições de Core Web Vitals de campo.

Artefatos locais desta sessão: /tmp/maps-motion-audit (capturas por largura/cenário, logs, auditorias e scripts de verificação). Não contém credenciais. A direção ainda depende da capacidade do modelo selecionado. Não há garantia de exclusividade absoluta, avaliação visual automática em produção, nota Awwwards, ranking SEO/GEO nem Core Web Vitals de campo.
