# Comparação de módulos SEO e marketing

A referência de partida é o SearchAnvil Desktop 0.1.6. A comparação descreve o código dessa versão e o que a área Search Research acrescenta. A importação usa observações fornecidas pelo utilizador, mantém a origem indicada no ficheiro e guarda um conjunto por site no perfil local do browser ou da aplicação.

| Módulo | SearchAnvil 0.1.6 | Cobertura no código atual e dados necessários |
| --- | --- | --- |
| Domain Overview | Search Health, problemas, páginas e desempenho técnico | A visão técnica já existe. A autoridade externa e as estimativas de alcance requerem métricas de uma fonte definida. |
| Organic Research | Sem pesquisa orgânica externa | As tabelas importadas mostram resultados, posições por data e páginas ordenadas por palavras-chave observadas. O ranking da tabela de páginas mede cobertura de keywords, sem inferir tráfego. |
| Keyword Magic Tool | Sem descoberta de keywords | Pesquisa e filtro de perguntas sobre o ficheiro importado. A expansão de seeds requer um corpus ou fornecedor de sugestões. |
| Keyword Overview | Sem métricas de keywords | Volume, dificuldade, CPC com moeda, intenção e observações datadas são exibidos quando constam do ficheiro. |
| Keyword Strategy Builder | Sem planeamento de keywords | O briefing oferece sugestões de queries relacionadas por termos. Clustering e gestão persistente do plano continuam pendentes. |
| Keyword Gap | Sem comparação de keywords | Diferença observada entre dois domínios no mesmo contexto e na data mais recente, condicionada à existência de observações de ambos. |
| Position Tracking | Sem recolha de posições | Histórico de posições importadas por motor, localização e dispositivo. Recolha automática e alertas continuam pendentes. |
| SERP Analysis | Sem dados de SERP | Mostra URLs, posições e funcionalidades da SERP presentes nas observações. A cobertura depende da captura importada. |
| Backlink Analytics | Apenas ligações detetadas no crawl | Perfil de backlinks importados com domínios de referência, URLs, âncoras e atributos. O índice de ligações é fornecido pelo utilizador. |
| Backlink Audit | Regras de ligações internas | Sinais de revisão sobre HTTP de origem e âncoras vazias nas ligações importadas. Uma avaliação de risco exige evidência adicional e validação humana. |
| Backlink Gap | Sem comparação externa | Lista domínios de referência observados apenas para o concorrente selecionado, com base na importação. |
| Site Audit | Crawler, auditoria técnica, indexação, histórico e amostragem de desempenho | Já disponível. |
| On-Page SEO Checker | Page Intelligence, Forge Priorities e recomendações por ocorrência | Já cobre recomendações técnicas e on-page. Recomendações comparativas de SERP exigem uma fonte apropriada. |
| Organic Traffic Insights | Sem Search Console nem GA4 | Exibe cliques e impressões quando fornecidos no mesmo registo importado. A junção automatizada de fontes de tráfego continua pendente. |
| Sensor | Sem índice de volatilidade | Movimento médio absoluto de posições nas duas últimas datas com observações comparáveis, para a amostra selecionada. Um índice de volatilidade do mercado requer amostras regulares e representativas. |
| SEOquake | Sem extensão | Pendente. Entrega independente como extensão para browser. |
| Traffic Analytics | Desempenho técnico de páginas | Pendente. Estimativas de visitas, canais e envolvimento requerem analytics autorizados ou fornecedor de dados. |
| Market Intelligence | Sem estimativas de mercado | Pendente. Exige dados regionais, de audiência e dimensão de mercado. |
| Competitor Monitoring | Sites com auditorias isoladas | Comparação de posições e backlinks importados. Monitorização e alertas automáticos continuam pendentes. |
| Topic Research | Sem pesquisa editorial | Sugestões provenientes de queries importadas com termos relacionados. A cobertura é limitada ao conjunto importado. |
| SEO Brief Generator | IA local para resumos e planos da auditoria | Briefing editorial descarregável com tópico, queries relacionadas, estrutura sugerida e métricas do rascunho. |
| SEO Writing Assistant | Sem editor de escrita | Contagem de palavras, menções da expressão e títulos Markdown durante a edição. Análise de estilo e legibilidade continuam pendentes. |
| AI Article Generator | Rascunhos de auditoria em IA local | Pendente para artigos completos. |
| Content Optimizer | Regras e recomendações para conteúdo rastreado | Verificação de texto introduzido acrescentada à análise de páginas existente. Otimização assistida de conteúdo completo fica pendente. |
| Content Repurposing | Sem reutilização multiformato | Pendente. |
| Local SEO | Sem gestão local | Pendente. Gestão de diretórios requer contas e fornecedores relevantes. |
| Map Rank Tracker | Sem posições locais | Pendente. Requer observações de mapas em coordenadas específicas. |
| Review Management | Sem gestão de avaliações | Pendente. Requer ligações autorizadas às plataformas e fluxos de resposta. |
| GBP Management | Sem Google Business Profile | Pendente. Requer OAuth e acesso autorizado a perfis. |
| AI Visibility | IA local para auditoria | Pendente. Requer recolha autorizada de respostas dos modelos e amostragem reproduzível. |
| Prompt Research | Sem dados de prompts da audiência | Pendente. Requer fontes de procura de prompts ou dados consentidos. |
| AI Brand Sentiment | Sem perceção da marca em respostas | Pendente. Requer amostra de respostas e validação do método de classificação. |
| Social Media | Sem publicação ou analytics | Pendente. Requer integrações e contas autorizadas por plataforma. |
| Influencer Analytics | Sem dados de criadores | Pendente. Requer fonte de métricas e audiência. |
| Advertising Research | Sem observações de publicidade | Pendente. Requer dados de anúncios e mercado. |
| PLA Research | Sem observações de anúncios de produtos | Pendente. Requer dados de anúncios de Shopping. |
| Ads Management | Sem gestão de campanhas | Pendente. Requer contas de publicidade autorizadas e fluxos de criação e alteração. |
| Digital PR | Sem diretório ou outreach | Pendente. Requer fonte licenciada de contactos e fluxos de divulgação. |
| Reporting | Histórico, comparação, relatórios e exportações CSV | Acrescenta exportação da investigação e do briefing. Personalização e distribuição automática continuam pendentes. |
| Data Products | API interna autenticada e exportação CSV | Acrescenta importação e exportação JSON com versão. Uma API pública comercial e feeds automatizados continuam pendentes. |

## Utilização

Em cada projeto, selecionar o site ativo e abrir **Keywords Explorer**, **Site Explorer**, **Acquisition**, **Backlink Explorer**, **Editorial tools** ou **Report Builder**. As áreas partilham o mesmo conjunto importado do site ativo. [Comparação dos módulos de exploração](SEO_EXPLORER_COMPARISON.md). O botão **Download format example** disponibiliza um JSON de referência. Substituir os registos de exemplo por observações reais, identificando a origem. A importação troca o conjunto daquele site e a exportação guarda uma cópia portátil.

Cada pesquisa inclui domínio, data ISO, palavra-chave, posição, motor, localização e dispositivo. Cada backlink inclui origem e destino. Métricas adicionais são opcionais. CPC inclui sempre a moeda. O formato aceita até 10.000 registos de cada tipo e ficheiros até 2 MB. O histórico tem a granularidade dos dados fornecidos. Uma ausência no ficheiro representa ausência de observação na amostra.
