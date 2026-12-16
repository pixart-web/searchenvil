# Comparação de funcionalidades com a lista do SE Ranking

A base é o código local que inclui os módulos de exploração, auditoria técnica e Performance Insights.

| Módulo | Base existente | Estado após a alteração |
| --- | --- | --- |
| Rank Tracker | Posições datadas importadas e evolução | Histórico e comparação por data. Recolha diária automática continua pendente. |
| Location Tracking | Contexto de pesquisa por localização | O campo de localização aceita país, cidade ou outra designação da fonte. A recolha por localização depende do fornecedor. |
| Device Tracking | Filtro de dispositivo | Nova comparação lado a lado de desktop e mobile para o mesmo domínio, query, data, motor e localização. |
| SERP Checker | Resultados da captura mais recente e histórico de posições | Nova vista de SERP com histórico de resultados para todos os domínios importados no contexto selecionado. |
| SERP Features | Funcionalidades da SERP importadas | Disponíveis nas vistas de resultados e histórico. |
| Competitor Tracking | Concorrentes e posição importada | A comparação por dispositivo também aceita o concorrente selecionado. |
| Keyword Research | Volume, intenção, dificuldade, CPC e filtros sobre dados importados | Mantida. Expansão com base externa continua pendente. |
| Competitive Research | Site Explorer e dados importados de publicidade, tráfego e keywords | Disponível com dados fornecidos pelo utilizador. |
| Traffic Analytics | Sessões observadas e estimativas importadas | Disponível nos módulos Acquisition e Site Explorer. |
| Website Audit | Crawl técnico, diagnósticos e comparação | Mantida. |
| On-Page SEO Checker | Recomendações técnicas por página | Nova verificação da frase-alvo em título, meta descrição, H1, outros headings e caminho do URL. |
| Content Marketing | Briefings, editor e verificações de texto | Disponível em Editorial tools e SearchAnvil AI. |
| Page Changes Monitor | Comparação de problemas de auditoria | Nova comparação de estado HTTP, destino, metadados, indexabilidade e assinatura de texto entre páginas presentes em ambos os crawls. Alertas autónomos continuam pendentes. |
| Backlink Checker | Perfis e domínios de referência importados | Mantido. |
| Backlink Monitor | Histórico importado de perdas e recuperações | Mantido. Captura automática continua pendente. |
| Backlink Gap | Comparação de fontes e interseção | Mantida. |
| Disavow | Ausente | Novo exportador local com validação, remoção de duplicados e ficheiro de texto UTF-8. A revisão e eventual submissão decorrem no Search Console. |
| Local Rank Tracker | Sem grelha geográfica | Nova grelha por query, data, latitude e longitude a partir de observações importadas. A aquisição automática das posições continua pendente. |
| Local Marketing | Ausente | Pendente para diretórios, avaliações e Google Business Profile. |
| Marketing Plan | Forge Priorities sem gestão de tarefas | Novo plano SEO partilhado por projeto, com prazo opcional, estados e arquivo. |
| SEO Dashboard | Search Health e portfólio | Mantidos. |
| Report Builder | Relatórios CSV e relatório de pesquisa personalizável | O relatório de pesquisa permite escolher secções. O agendamento de relatórios continua pendente. |
| White Label | Marca própria do SearchAnvil | Personalização por agência pendente. |
| Lead Generator | Formulário de interesse no site de marketing | Widget incorporável de auditoria para captação de clientes pendente. |
| Agency Management | Organizações, membros e papéis | Isolamento e permissões existentes. Portais e acesso granular de clientes continuam pendentes. |
| API | API REST autenticada | Plano SEO disponível também por API, com permissões de projeto. |
| MCP Server | Ausente | Pendente. |
| AI Skills | Fluxos locais para rascunhos e análise de auditorias | Mantidos. Uma biblioteca configurável de workflows continua pendente. |
| Integrations | Importação de dados, PageSpeed Insights e CrUX | Conectores diretos de Analytics, Search Console, WordPress e automação continuam pendentes. |
| Mobile App | Aplicação web com navegação responsiva | Aplicação móvel nativa pendente. |

## Formato das observações locais

No exemplo JSON da área de pesquisa, `localRanks` é uma lista opcional de registos com `keyword`, `date` (`YYYY-MM-DD`), `latitude`, `longitude` e `position`. Cada captura deve pertencer ao site ativo. Usar `null` para um ponto consultado onde o site ficou fora dos resultados. A ausência de registo na grelha indica que aquele ponto não foi fornecido.

[Formato oficial do ficheiro Disavow](https://support.google.com/webmasters/answer/2648487)
