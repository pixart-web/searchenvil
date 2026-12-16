# Comparação de funcionalidades de monitorização

Em **Website monitoring**, cada site pode ter uma agenda recorrente com intervalo entre 60 minutos e sete dias, limite de páginas e caminhos prioritários. Após falhas, a opção adaptativa diminui o intervalo aplicado a novas execuções até ao mínimo de 30 minutos. A agenda é guardada na base de dados. O worker verifica tarefas pendentes enquanto está em execução e recupera despachos pendentes a partir da base de dados.

## Monitorização contínua

| Funcionalidade | Cobertura no SearchAnvil |
| --- | --- |
| Websites 24/7 e auditorias recorrentes | Nova agenda por site, com execução contínua quando o worker está online. O desktop depende da app em execução. |
| Frequência adaptativa | Intervalo reduzido quando o último crawl terminou em falha. A frequência por taxa de mudança de cada página continua pendente. |
| Páginas prioritárias | Caminhos escolhidos pelo utilizador são colocados antes das páginas descobertas. Continuam sujeitos às regras de crawl. |
| Páginas novas e removidas | Diferença entre conjuntos observados nos dois crawls concluídos mais recentes. A ausência na amostra pode depender do âmbito do rastreio. |
| Disponibilidade e HTTP | Avisos de crawls falhados e novos HTTP 4xx/5xx em páginas comparáveis. A cobertura tem a frequência do crawl. |
| Redirecionamentos e indexabilidade | Estados, URL final, canonical e diretivas robots comparáveis entre crawls. |
| Sitemaps e robots.txt | Alteração do conjunto de URLs descobertos através de sitemaps e assinatura do conteúdo de robots.txt quando disponível. |
| Dados estruturados e hreflang | Regras existentes voltam a correr em cada crawl. A comparação assinala mudanças na assinatura JSON-LD ou nas declarações HTML recolhidas. |

## Histórico de alterações

| Funcionalidade | Cobertura no SearchAnvil |
| --- | --- |
| Histórico por página e comparação de versões | História dos últimos 30 crawls concluídos que possam conter o URL. Comparação existente mostra alterações em páginas emparelhadas. |
| Títulos, descrições, conteúdo, canonical e robots | Valores de metadados e diretivas e assinatura do texto principal nos crawls comparáveis. |
| Snapshots HTTP e headers | Estado, URL final e valores de cabeçalhos selecionados, guardados como dados de auditoria. |
| Snapshots HTML e DOM | Metadados do HTML original e dados da amostra do DOM Chromium. Arquivo integral do HTML, do DOM e dos corpos HTTP continua pendente. |
| Histórico de robots.txt | Assinatura dos conteúdos observados na execução e aviso quando existem diferenças comparáveis. |
| Origem dos problemas | Evidência por URL, campo e crawl. A atribuição a deploys, CMS ou equipas continua pendente. |

## Alertas e priorização

| Funcionalidade | Cobertura no SearchAnvil |
| --- | --- |
| Alertas e filtros | Eventos recentes na aplicação, atualizados de 30 em 30 segundos quando a vista está aberta. Inclui filtros por tipo de evento. |
| Alertas personalizados, email e Slack | Regras configuráveis de entrega, email e Slack continuam pendentes. |
| Segmentação e páginas críticas | Caminhos prioritários e filtros de crawl existentes. Priorização por tráfego, conversões e impacto de negócio continua pendente. |
| Health Score e recomendações | Cada crawl continua a gerar Search Health e Forge Priorities. Recomendações destinadas a equipas específicas continuam pendentes. |

## Monitorização avançada

| Funcionalidade | Cobertura no SearchAnvil |
| --- | --- |
| Logs do servidor, bots de pesquisa e crawlers de IA | Pendente para dados de servidor externos. |
| Lighthouse e Core Web Vitals | Medições locais amostradas acompanham os crawls recorrentes quando Chromium está disponível. Lighthouse e CrUX continuam disponíveis por pedido no Performance Insights. |
| Elementos personalizados e informação de produtos | Pesquisas literais no HTML e extração CSS podem ser guardadas na agenda. O histórico permite consultar os valores observados, incluindo preços quando o seletor os identifica. |
| Conformidade editorial, legal e de marca | Sinais de termos e elementos específicos são configuráveis. Avaliação automática de conformidade continua pendente. |
| IndexNow | Pendente. |
| Analytics | Dados de aquisição e pesquisa importados. Conectores diretos continuam pendentes. |
| API e MCP | A API autenticada disponibiliza configuração, avisos e histórico por site. MCP continua pendente. |
