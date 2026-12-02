# Geração de sites: modelos, diversidade e SEO/GEO

Revisão em 02/12/2026. Recomendação prática para este sistema: **GPT-6.2 Sol**. A comparação de preços é documental; a avaliação visual real abaixo cobre somente Sol/Terra e uma amostra pequena, sem benchmark universal entre fornecedores.

## Diagnóstico da produção

- Modelo configurado: `gpt-6-sol`. Cinco gerações recentes registraram US$ 0,095314–0,124924.
- Prompt personalizado pede HTML responsivo, imagens, animações e CTAs com perguntas. Não define composição por empresa nem critérios técnicos detalhados. Foi preservado.
- Duas barbearias publicadas tinham praticamente a mesma manchete (“Seu estilo. Sua marca.”), paletas escuras semelhantes e nenhuma marcação JSON-LD. Três páginas consultadas tinham descrição, mas nenhuma tinha dados estruturados. Não foi feita uma auditoria completa de todos os sites.

## Preços e decisão

USD por milhão de tokens Standard, contexto curto, sem cache ou ferramentas no exemplo. Exemplo comparável: 2.000 tokens de entrada + 8.000 de saída, incluindo raciocínio quando faturado como saída. Não é promessa de preço por site.

| Modelo | Entrada | Saída | Exemplo | Consideração |
|---|---:|---:|---:|---|
| GPT-6 Sol, anterior | 2,00 | 10,00 | 0,0840 | Integração existente |
| **GPT-6.2 Sol** | **2,00** | **10,00** | **0,0840** | Recomendado para a implementação atual; evolução sem elevar estas tarifas |
| GPT-6.1 Terra | 1,00 | 5,00 | 0,0420 | Alternativa econômica; consumo final depende do volume gerado |
| GPT-6 Luna | 0,10 | 0,50 | 0,0042 | Menor tarifa; pede maior revisão de composição e código |
| GPT-6.2 Astra | 8,00 | 40,00 | 0,3360 | Opção de maior orçamento |
| Claude Sonnet 5.5 | 2,00 | 10,00 | 0,0840 | Alternativa de coding; exige outra integração/chave e validação própria |
| Gemini 3.8 Flash | 0,75 | 3,75 | 0,0315 | Tarifa promocional até 31/12/2026; 1,50/7,50 a partir de 01/01/2027; exige outra integração |

Fontes: [OpenAI preços](https://developers.openai.com/api/docs/pricing), [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol), [GPT-6.1 Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra), [Claude preços](https://platform.claude.com/docs/en/about-claude/pricing), [Gemini preços](https://aistudio.google.com/docs/pricing#gemini-3.8-flash). A recomendação considera o suporte já disponível e o teste local; não afirma superioridade universal de design. A conta respondeu HTTP 200 à consulta de disponibilidade dos três modelos OpenAI Sol/Terra/Luna, sem geração nessa consulta.

## Amostra com geração real, sem publicação ou envio

Mesmo prompt personalizado de produção e os mesmos dados/briefing para a comparação de João Barber. Responses API, Standard, raciocínio low, saída limitada a 18.000 tokens. Conteúdo foi salvo localmente e não entrou em operações de envio.

| Rascunho | Modelo | Tokens | Custo USD | Tempo da API | HTML preparado |
|---|---|---:|---:|---:|---:|
| João Barber, inicial | GPT-6.2 Sol | 2.811 | 0,020894 | 30,2 s | 6.717 bytes |
| Kelver Marques Barbearia | GPT-6.2 Sol | 3.220 | 0,024576 | 35,9 s | 8.119 bytes |
| João Barber, comparação | GPT-6.1 Terra | 5.872 | 0,025752 | 59,4 s | 16.575 bytes |
| João Barber, após ajustes de acessibilidade | GPT-6.2 Sol | 3.010 | 0,022708 | 32,0 s | 7.455 bytes |

Total estimado das quatro chamadas: **US$ 0,093930**, registrado nos artefatos de auditoria local e separado dos custos de operações comerciais do painel. O Terra tem tarifa menor, mas nesta amostra consumiu mais tokens e custou mais que o Sol para a mesma empresa. Isso não permite extrapolar uma economia fixa para todas as gerações. A comparação com custos históricos também envolve prompts e conteúdos diferentes.

Os rascunhos finais foram examinados visualmente e no navegador em 320/375/768/1440 px: sem rolagem horizontal, dependências externas ou erros de JavaScript. A checagem axe-core WCAG 2 A/AA e 2.1 AA não apontou violações nos três documentos finais. Isso não substitui revisão manual nem comprova conformidade completa. O primeiro rascunho revelou um contraste marginal e SVG sem nome; a paleta foi ajustada e o normalizador passou a tratar SVG decorativo sem nome.

## Implementação do prompt

- `backend/src/site-prompt.ts`: novo padrão editável e requisitos técnicos aplicados também a prompts personalizados. Preferências do administrador continuam presentes, sem expansão recursiva dos dados da empresa.
- `backend/src/site-design.ts`: briefing determinístico por nome/cidade/segmento/endereço, com oito composições, oito paletas e quatro famílias tipográficas, além de direção de conteúdo e grafismo. Empresas podem compartilhar uma família; não há garantia matemática de layout único para cada negócio. O objetivo é variar a estrutura e o conteúdo, não apenas cores.
- Dados ausentes não autorizam inventar avaliações, estatísticas, equipe, horários, credenciais ou serviços especializados. Sem fotos fornecidas, usa grafismos autorais em CSS/SVG. O CTA mantém perguntas contextuais e o telefone conhecido.
- `backend/src/site-document.ts`: parser HTML5, idioma/viewport/title/description/social cards e LocalBusiness factual; remove marcação contraditória/inventada. Canonical `/` resolve no alias publicado da página única; ao adotar um domínio definitivo, a recomendação do Google é preferir canonical absoluta. Não é gerado um sitemap com URL fictícia.
- Limites: 180 KB de HTML final, 12 KB de JS local; recusa documento incompleto, ausência de main/h1 único, CSS/JS externo, @import e iframe. A API tem timeout de 180 s e limite de 18.000 tokens de saída. Não há repetição paga automática; uso e briefing ficam salvos antes de validar/publicar.
- Interface apresenta modelos e tarifas verificadas, mantendo a opção de identificador personalizado. Preços novos ficam congelados somente nos novos registros; histórico não é recalculado.

## SEO, GEO e performance: alcance real

HTML inicial legível, dados locais consistentes, headings claros, respostas úteis e dados estruturados ajudam os mecanismos a compreender a página. O Google informa que suas práticas de SEO também valem para recursos de IA e não exige otimização especial adicional. Não há garantia de indexação, posição ou citação por IA. Conteúdo/URLs fornecidos são tratados como dados, sem atribuir ao negócio fatos não comprovados.

Metas de campo recomendadas: LCP <=2,5 s, INP <=200 ms e CLS <=0,1 no percentil 75. Os testes locais de recursos, layout e acessibilidade não constituem medição de campo/CrUX nem nota de Lighthouse. Search Console, domínio definitivo, conteúdo revisado pelo negócio e medição após publicação continuam relevantes.

Fontes: [Google: recursos de IA e SEO](https://developers.google.com/search/docs/appearance/ai-features), [Google: canonical](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [Web Vitals](https://web.dev/articles/vitals), [parse5](https://parse5.js.org/).
