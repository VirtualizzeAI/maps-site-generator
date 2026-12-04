# Gerador autônomo de sites — 4 de dezembro de 2026

## Diagnóstico dos três sites de estética

Foram abertos no navegador os sites publicados de [Anna Katarina](https://anna-katarina-centro-esteti-virtualizzeautomacao-1641s-projects.vercel.app), [BotoEsthetic](https://clinica-botoesthetic-mossor-virtualizzeautomacao-1641s-projects.vercel.app) e [Clínica Paloma Silva](https://clinica-paloma-silva-8174d0-virtualizzeautomacao-1641s-projects.vercel.app), em desktop e celular. Todos usavam GPT-6.2 Sol, zero imagens e um SVG decorativo. O prompt salvo pedia fotos, mas o contrato interno limitava fotos às fornecidas (a lista era sempre vazia), proibia fontes web e orientava grafismos CSS/SVG. A composição, paleta e tipografia também eram escolhidas separadamente por hash. Isso dava diferenças superficiais e escolhas incoerentes para estética.

## Fluxo aplicado ao gerador

1. Diretor de arte cria uma identidade em JSON: conceito, marca, manchete, paleta, família tipográfica, arquitetura e dois briefs fotográficos específicos.
2. Recebe contexto da empresa, preferências, exploração criativa de composição e até cinco identidades recentes da mesma organização para evitar repetição. Nome/categoria/endereço são dados, não instruções. A memória inclui direção fotográfica, não apenas cores.
3. GPT-Image-2.6 Flare gera hero e apoio em chamadas separadas. Não há cópia automática de fotos do Google nem coleção fixa de fotos. A API de imagens usa a mesma chave OpenAI.
4. Sharp comprime os arquivos WebP. Fotos e fontes com licenças locais entram no manifesto que o modelo do site deve usar.
5. Modelo principal gera HTML/CSS com briefing, ativos e preferências; validação estrutural e metadados factuais são aplicados antes de publicar o pacote completo na Vercel.

Um primeiro protótipo com briefing por empresa ainda repetiu creme, retrato e cerâmica. A memória das últimas identidades e os direcionamentos de exploração foram incorporados a partir dessa comparação. Não se trata de retocar manualmente o HTML de cada empresa.

## Consumo e falhas

São quatro chamadas por site real: identidade, imagem principal, imagem de apoio e HTML. Cada resposta paga atualiza o consumo acumulado do vínculo da empresa. Falha posterior preserva as etapas já pagas; não há repetição automática. Falha de acesso ao modelo de imagens interrompe a criação com erro explicável, sem publicar um site sem os ativos exigidos.

`steps` guarda o consumo/modelo/tarifa por etapa. O custo de texto usa a tabela existente; imagens usam tarifas próprias verificadas em 04/12/2026 no [modelo oficial](https://developers.openai.com/api/docs/models/gpt-image-2.6-flare): entrada de texto US$ 5/milhão, entrada de imagem US$ 8/milhão e saída de imagem US$ 30/milhão. O fluxo gera a partir de texto, sem imagens de entrada/cache. Uso incompleto/modelo sem preço permanece indisponível, sem estimativa inventada. [Contrato da API](https://developers.openai.com/api/reference/resources/images/methods/generate).

O frontend mantém registros antigos e permite expandir o consumo das novas gerações. O modo mock continua sem custo.

## Limites

- As fotos são ilustrativas e identificadas como geradas por IA; não provam instalações, equipe, serviços ou resultados da empresa.
- Não foram acrescentados serviços, avaliações, preços ou credenciais fictícios para preencher o site.
- O contexto comercial ainda depende dos dados encontrados na prospecção; ausência de catálogo exige conteúdo mais geral.
- Fontes locais são opções licenciadas, não geração de uma família tipográfica nova por marca.
- Memória visual e briefing reduzem repetição, sem garantia matemática de exclusividade ou qualidade estética perfeita em todas as gerações.
- Verificações de estrutura, arquivos e tamanho não medem métricas de campo nem garantem ranqueamento SEO/GEO.
- Sites existentes e mensagens pendentes não são refeitos ou reenviados por essa atualização.

## Validação realizada

- 160 testes em 23 arquivos e build backend. Lint/build frontend e navegador para consumo por etapa, dados antigos, perfil visualizador e celular. Imagem Docker com Sharp e fontes locais validada.
- Três rascunhos produzidos pelo fluxo, sem edição manual de HTML, com revisão visual em desktop/celular. Anna Katarina ficou editorial em creme/verde; BotoEsthetic em roxo/lilás/menta com fotos em colagem; Paloma Silva em azul, tipografia sans e foto vertical. Casos são amostras, não garantia para qualquer empresa.
- Verificação nas larguras 320, 375, 768 e 1440 px: sem rolagem horizontal da página, fotos quebradas, erros JS ou requisições externas. Axe WCAG 2 A/AA e 2.1 AA sem violações detectadas nas três páginas. Não mede todas as necessidades de acessibilidade ou desempenho de campo.
- Links de WhatsApp preservaram os números das empresas; nenhum foi acionado. Os rascunhos não foram publicados, vinculados ao histórico ou enviados.
- Um projeto temporário sem dados de empresas verificou publicação real de WebP e WOFF2, acesso público e bytes corretos na Vercel; removido ao terminar (HTTP 204).
- O teste cobriu erro HTTP 520 na etapa de HTML e recusa de briefing pela validação local. Consumo anterior permaneceu salvo, sem publicação/envio ou repetição automática. Limites de texto do briefing foram ampliados para acomodar descrições detalhadas e cores hex curtas são normalizadas.

| Rascunho final | Consumo estimado OpenAI |
| --- | ---: |
| Anna Katarina | US$ 0,1463630 |
| BotoEsthetic | US$ 0,1467572 |
| Clínica Paloma Silva | US$ 0,1457215 |
| Total dos três | US$ 0,4388417 |

Protótipos e tentativas falhas anteriores acrescentaram US$ 0,5731915 com uso retornado, totalizando US$ 1,0120332 nos testes desta auditoria. As chamadas locais não entram nos totais das operações comerciais. Uma falha de transporte pode ter cobrança no provedor sem uso retornado; a estimativa não substitui a fatura.
