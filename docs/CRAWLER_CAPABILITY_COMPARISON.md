# Comparação das funcionalidades de crawling técnico

| Área | Funcionalidade | Cobertura |
| --- | --- | --- |
| Crawl | Crawl de websites | Disponível por navegação e sitemaps, com limites de páginas e profundidade. |
| Crawl | Listas de URLs | Implementado para URLs da mesma origem, com eliminação de duplicados e sem descoberta de novas páginas. Redirecionamentos continuam sujeitos ao âmbito e a robots.txt. |
| Crawl | Renderização JavaScript | O Chromium é usado na amostragem de desempenho. A recolha e auditoria do DOM renderizado em todas as páginas continuam pendentes. |
| Crawl | Sites autenticados | Pendente. Requer armazenamento de credenciais e isolamento de sessões. |
| Crawl | User-agent, velocidade e profundidade | User-agent e espaçamento mínimo entre pedidos configuráveis; profundidade e limite de páginas já disponíveis. |
| Crawl | Inclusão e exclusão | Filtros de prefixo do caminho. Aplicam-se às páginas pedidas e aos redirecionamentos na modalidade restrita. Um caminho excluído não é percorrido para descobrir outras páginas. |
| Crawl | Robots personalizado | Regras adicionais são combinadas com o robots.txt publicado para restringir o âmbito. |
| Crawl | Agendamento, armazenamento e comparação | Agendamento pontual dentro dos próximos 30 dias, com fila persistente enquanto o runtime está disponível. Histórico e comparação já disponíveis. Recorrência e execução com a app fechada continuam pendentes. |
| Auditoria | Códigos HTTP, 4xx e 5xx | Disponível. |
| Auditoria | Redirecionamentos e cadeias | Disponível. |
| Auditoria | Titles, descriptions e headings | Disponível. |
| Auditoria | Canonicals, robots directives e indexabilidade | Disponível. |
| Auditoria | Hreflang e SEO internacional | Sintaxe e reciprocidade do hreflang HTML nas páginas observadas. Cabeçalhos HTTP e sitemaps internacionais continuam pendentes. |
| Auditoria | Links internos e externos | Ligação e destino recolhidos; verificações de estado para páginas internas rastreadas. Validação HTTP de todos os destinos externos continua pendente. |
| Auditoria | Imagens e ALT | Disponível. |
| Auditoria | Duplicação exata e aproximada | Duplicação exata já disponível. Nova deteção aproximada lexical por assinatura MinHash, com evidência dos URLs semelhantes. |
| Auditoria | Similaridade semântica e clustering | Pendente para conteúdo das páginas. A similaridade nova mede palavras em comum e o clustering editorial existente agrupa keywords importadas. |
| Auditoria | Dados estruturados | Extração e validação da sintaxe JSON-LD. Validação de vocabulário e elegibilidade continua pendente. |
| Auditoria | Usabilidade móvel e acessibilidade | Viewport e ALT disponíveis. Testes de interação móvel e auditoria de acessibilidade abrangente continuam pendentes. |
| Auditoria | Ortografia e gramática | Pendente. |
| Extração | XPath, CSS e regex | CSS simples implementado para texto. XPath, regex e atributos personalizados continuam pendentes. |
| Extração | Pesquisa no código-fonte | Pesquisa literal, sensível a maiúsculas, configurada antes do crawl. Guarda o resultado da pesquisa, sem guardar o HTML bruto. |
| Extração | JavaScript personalizado | Pendente. Requer execução isolada e política de rede para código fornecido pelo utilizador. |
| Extração | Segmentação | Seleção por lista e filtros de caminho no crawl. Segmentação persistente de resultados continua pendente. |
| Extração | Arquitetura visual | Grafo por profundidade com as ligações internas observadas numa amostra de até 80 páginas e 400 ligações. |
| Extração | Sitemaps XML | Exportação de páginas HTML indexáveis com resposta HTTP 200, da mesma origem, excluindo URLs com canonical para outro destino. |
| Extração | Exportação e relatórios | CSV de auditoria e relatório existentes, sitemap XML acrescentado. Extrações personalizadas visíveis no detalhe da página. |
| Integrações | Google Analytics | Aquisição aceita observações importadas; conector direto pendente. |
| Integrações | Google Search Console | Cliques/impressões importados; conector direto pendente. |
| Integrações | PageSpeed Insights | Desempenho medido localmente; integração PageSpeed Insights pendente. |
| Integrações | Looker Studio | Pode receber CSV por um fluxo externo; conector dedicado pendente. |
| Integrações | IA externa, local e Ollama | IA local disponível para rascunhos de auditoria; Ollama e fornecedores externos pendentes. |
| Integrações | Notificações por email | Pendentes. |

Em **Crawl & audit history → Advanced crawl options**, introduzir uma opção por linha nos campos de lista. As regras adicionais apenas restringem o crawl. Uma lista inicia pelos URLs indicados e não segue links encontrados no HTML. Num crawl normal com filtros de inclusão, os pontos de entrada que não correspondam são ignorados. A configuração, os resultados da extração e as assinaturas são guardados no crawl correspondente.
