# Comparação dos módulos de auditoria aprofundada

| Módulo | Antes desta alteração | Cobertura atual |
| --- | --- | --- |
| Prioritized Hints | 37 regras e recomendações ordenadas por prioridade | 45 regras contextualizadas, com evidência para as oito verificações novas. O catálogo de 300+ diagnósticos continua por cobrir. |
| Audit Comparison | Comparação entre crawls com ocorrências novas, resolvidas ou persistentes | Mantida. O histórico ganhou gráficos de pontuação e volume rastreado. |
| JavaScript Crawling | Chromium nas amostras de desempenho | A amostra de páginas concluídas inclui dados do DOM depois de JavaScript. O crawler completo continua a recolher HTML inicial. |
| Rendered Analysis | Métricas do browser sem contraste com o HTML | Comparação por página de título, meta descrição, canonical, meta robots e primeiro H1. Apenas compara o mesmo URL final. |
| Indexability | Canonical, meta robots, diretivas HTTP, sitemap e conflitos | Mantida, com comparação visual da meta robots observada na amostra renderizada. |
| Links | Links internos e externos, diagnóstico de ligações internas rastreadas | Mantido. Continua sem verificação HTTP de todos os destinos externos. |
| On-Page SEO | Diagnósticos técnicos por página | O detalhe da página apresenta os novos sinais e as divergências entre HTML e DOM. |
| Redirects | Estados e cadeias HTTP | Mantidos. |
| Internal Structure | Profundidade, links internos, órfãos e grafo aproximado | Mantida. |
| Search Traffic | Métricas de pesquisa importadas no Site Explorer | O detalhe técnico apresenta cliques e impressões importados para aquele URL, com a data e o contexto de cada observação. |
| XML Sitemaps | Descoberta, regras de HTTP e indexabilidade e exportação XML | Mantido. A cobertura não inclui validação completa do esquema ou todas as extensões de sitemap. |
| Security | Verificações de HTTPS e conteúdo misto | Foram acrescentadas duas observações passivas do HTTP, para HSTS e nosniff. São avisos de endurecimento da configuração. |
| International SEO | Hreflang no HTML e reciprocidade entre páginas observadas | Mantido. Hreflang de cabeçalhos e sitemaps continua pendente. |
| Accessibility | Verificação de ALT | Foram acrescentados sinais sobre idioma do documento e iframes sem rótulo explícito no HTML original. Uma auditoria WCAG completa continua pendente. |
| AMP | Sem diagnósticos dedicados | Foram acrescentadas verificações do URL amphtml, do marcador em destinos rastreados e do canonical e runtime em documentos AMP. A validação oficial completa continua pendente. |
| Duplicate Content | Deteção exata e aproximada de texto principal | Mantida. |
| Mobile Friendly | Verificação de viewport | A auditoria sinaliza pedidos de bloqueio ou limitação de zoom no viewport. A verificação visual em dispositivos continua pendente. |
| Performance | Amostras de desempenho com Chromium | Mantidas. A mesma navegação guarda um conjunto limitado de campos do DOM. |
| Desktop / Cloud | macOS e serviços aptos a execução no servidor | O novo armazenamento é usado pelo mesmo worker. Chromium tem de estar provisionado no ambiente que executa as amostras. |
| Audit History | Lista por site e comparação de crawls | Gráficos de Search Health e páginas rastreadas para os 20 crawls pontuados mais recentes do site ativo. |

A migração acrescenta uma coluna opcional por amostra de desempenho. Os crawls anteriores continuam acessíveis. Para recolher evidência renderizada e novos sinais técnicos, é necessário executar um crawl na versão atualizada. O browser guarda os campos apresentados, sem reter HTML renderizado ou funcionalidade de reprodução do DOM.

- [Especificação AMP HTML](https://amp.dev/documentation/guides-and-tutorials/learn/spec/amphtml)
- [W3C · Idioma na página HTML](https://www.w3.org/WAI/WCAG22/Techniques/html/H57)
- [MDN · Proteção nosniff](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/MIME_types)
