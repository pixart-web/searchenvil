# Comparação dos módulos de exploração SEO

A base é o código local que já incluía Search Research. A área analítica trabalha sobre observações importadas em JSON e os resultados técnicos vêm dos crawls do SearchAnvil. Cada conjunto importado pertence ao site selecionado. Os campos novos são opcionais e os ficheiros antigos continuam compatíveis.

| Módulo | Base existente | Estado após esta alteração |
| --- | --- | --- |
| Site Explorer | Search Health por site | Nova exploração de observações orgânicas por host, host e subdomínios, ou URL exato. |
| Organic Keywords | Posições importadas | Disponível no Keywords Explorer e no âmbito do Site Explorer. |
| Organic Competitors | Seleção manual de concorrente | Nova descoberta na amostra por quantidade de queries partilhadas, no mesmo contexto e na mesma data. |
| Top Pages | Ranking pela quantidade de keywords | Nova tabela por estimativa de visitas fornecida em `estimatedVisits`. A app conserva o maior valor por URL na mesma data e contexto para evitar multiplicar estimativas repetidas. |
| Content Gap | Keyword gap importado | Disponível no Keywords Explorer, comparando dois domínios na mesma amostra. |
| Paid Search | Ausente | Nova vista de datasets importados, com keyword, anúncio, landing page, impressões e cliques. |
| Traffic Explorer | Ausente | Nova vista de sessões importadas por data, canal, origem e landing page. |
| Backlink Explorer | Perfil importado | Rota e menu próprios, com vistas por objetivo. |
| Referring Domains | Agrupamento dos backlinks | Disponível no perfil, com contagem de domínios e origem por ligação. |
| Link History | Ausente | Novo histórico de primeiras observações, perdas e recuperações baseadas em estados explícitos e datados. |
| Anchor Analysis | Âncora por registo | Nova distribuição do texto-âncora entre backlinks ativos conhecidos. |
| Broken Backlinks | Sinal de erro na origem | Nova vista que usa `targetStatus` importado, com respostas HTTP 4xx e 5xx no destino. |
| Link Intersect | Gap perante um concorrente | Nova interseção de domínios que apontam para pelo menos dois outros sites do conjunto e estão ausentes do perfil ativo. |
| Domain Rating | Ausente | Pendente. Requer um grafo de links com cobertura conhecida e uma metodologia de força de domínio. |
| URL Rating | Ausente | Pendente. Requer um grafo de links por URL e uma metodologia de força da página. |
| Keywords Explorer | Pesquisa e filtros sobre dados importados | Menu próprio, com métricas e comparação. Descoberta externa de novas queries continua pendente. |
| Keyword Difficulty | Dificuldade importada | Disponível quando fornecida pela fonte. Cálculo próprio continua pendente. |
| Traffic Potential | Ausente | Métrica importada exibida em separado do volume e das visitas estimadas de uma página. |
| Keyword Clustering | Sugestões por termos | Novos grupos lexicais sobre as queries importadas. Uma query pode pertencer a vários grupos. |
| SERP Overview | Resultados e funcionalidades importados | Disponível no Keywords Explorer, para a cobertura fornecida pela fonte. |
| Rank Tracker | Histórico e movimento importados | Disponível por contexto. Monitorização e recolha automática continuam pendentes. |
| Site Audit | Crawler, diagnóstico e comparação | Disponível em Audit & fix. |
| Content Explorer | Pesquisa editorial limitada | Parcial. Site Explorer encontra páginas com estimativas importadas. Pesquisa num índice de conteúdos externos continua pendente. |
| AI Content Helper | IA local para auditoria e verificações editoriais | Parcial. Grupos de queries e ferramentas editoriais estão no mesmo grupo que a IA local. Assistência temática com LLM em edição continua pendente. |
| Brand Radar | Ausente | Pendente. Requer fonte de menções em respostas de IA com amostragem verificável. |
| GSC Insights | Cliques e impressões importados por query | Visíveis por query e página em Site Explorer. Ligação direta ao Search Console e relatórios próprios continuam pendentes. |
| Web Analytics | Medições técnicas do carregamento | Aquisição aceita sessões importadas. Recolha própria e métricas de utilização adicionais continuam pendentes. |
| Bot Analytics | Logs da aplicação e atividade do crawler interno | Pendente para atividade de bots nos sites, que requer dados de servidor ou analytics próprios. |
| GBP Monitor | Ausente | Pendente. Requer acesso autorizado ao perfil e recolha periódica. |
| Social Media Manager | Ausente | Pendente. Requer contas autorizadas e integrações por plataforma. |
| Batch Analysis | Vários sites no projeto com auditorias individuais | Portfolio permite enfileirar auditorias para sites selecionados e mostra o resultado de cada pedido. |
| Portfolios | Projetos com vários sites e seleção ativa | Novo resumo dos sites do projeto, pontuação, páginas e estado da auditoria mais recente. |
| Alerts | Estados e histórico dentro da app | Pendente para regras e entrega de notificações. |
| Patches | Recomendações e prioridades | Pendente para alterações efetivas. Requer uma integração autorizada de publicação e possibilidade de reversão. |
| IndexNow | Ausente | Pendente para publicação de alterações autenticadas de URLs. |
| Report Builder | Relatórios de auditoria e CSV | Novo relatório de pesquisa em Markdown com seleção de secções. Relatórios automáticos continuam pendentes. |
| SEO Toolbar | Ausente | Pendente como distribuição independente para browser. |
| API / MCP | API interna autenticada e exportação JSON | API da própria app existente. Integração MCP e API pública continuam pendentes. |

## Formato de importação

Em qualquer módulo de pesquisa, descarregar o exemplo JSON, substituir as observações de demonstração e importar o ficheiro. Todos os módulos usam o mesmo conjunto do site ativo.

- `searches` suporta `trafficPotential` e `estimatedVisits` opcionais. As métricas são fornecidas pela fonte do dataset.
- `backlinks` aceita `targetStatus`, `observedOn` e `state` opcionais. Os estados são `present` e `lost`; cada estado requer uma data. O campo legado `status` continua a representar a origem.
- `paid` aceita linhas com `date`, `keyword` e `landingUrl`, e opcionalmente `adTitle`, `impressions` e `clicks`.
- `traffic` aceita linhas com `date`, `channel` e `sessions`, e opcionalmente `source` e `pageUrl`.

A ausência de uma observação limita as conclusões à amostra importada. Os módulos de aquisição não recolhem dados nem enviam alterações a serviços externos.
