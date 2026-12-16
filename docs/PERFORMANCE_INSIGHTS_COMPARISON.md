# Performance Intelligence · PageSpeed Insights e CrUX

O SearchAnvil mantém as medições locais do crawler e da amostra Chromium. Em **Website Performance → Performance Insights**, é possível pedir uma análise Google para a página inicial ou uma página da amostra, em modo desktop ou mobile. Os resultados externos são apresentados por origem dos dados e não alteram a pontuação das auditorias locais.

## Métricas

| Métrica | Antes | Cobertura atual |
| --- | --- | --- |
| LCP | Amostra local Chromium | Local, Lighthouse e CrUX p75, conforme disponibilidade. |
| INP | Ausente | CrUX p75 para interações de utilizadores reais. O carregamento laboratorial por si só não recolhe INP. |
| CLS | Amostra local Chromium | Local, Lighthouse e CrUX p75. |
| FCP | Ausente | Lighthouse e CrUX p75. |
| TTFB | Amostra local Chromium | Local, Lighthouse quando a medição de navegação está disponível, e CrUX p75. |
| TBT | Ausente | Lighthouse. |
| Speed Index | Ausente | Lighthouse. |

## Diagnósticos

A integração pede as categorias Performance, Acessibilidade, Boas Práticas e SEO. Mostra as recomendações aplicáveis que o Lighthouse devolve, com valores, poupanças estimadas e exemplos de recursos ou elementos quando disponíveis. A cobertura depende da versão do Lighthouse usada pelo Google e das características da página.

| Área | Antes | Cobertura disponível na integração |
| --- | --- | --- |
| Imagens | ALT no crawl | Auditorias a dimensões, formatos, eficiência e carregamento, conforme o relatório. |
| JavaScript e CSS | Diagnóstico técnico do HTML | Código não utilizado, bloqueios, execução e recursos bloqueantes. |
| Rede e servidor | Tempos de resposta do crawler e TTFB | Latência, pedidos e dependências, quando presentes nos diagnósticos. |
| Cache e fontes | Cobertura local limitada | Políticas de cache e carregamento de fontes. |
| DOM, CPU, layout e rendering | Amostras locais de LCP e CLS | Complexidade do DOM, tarefas longas e causas de bloqueio ou instabilidade identificadas pelo Lighthouse. |
| Recursos | Tamanho HTML | Transferência e poupanças por diagnóstico. |
| Acessibilidade | Idioma, ALT, iframe e zoom | Contraste, nomes acessíveis, ALT, labels, semântica e regras ARIA que a análise automatizada conseguir aplicar. |
| Boas práticas | HTTPS, conteúdo misto e cabeçalhos | HTTPS, erros do browser e verificações de compatibilidade das categorias do Lighthouse. |
| SEO | Indexabilidade, descriptions, titles, links, robots.txt e hreflang | Soma-se a categoria SEO externa. Os diagnósticos técnicos do crawl continuam disponíveis. |

## Execução e acesso

- **Desktop e mobile.** O utilizador escolhe o perfil do Lighthouse. O serviço Google gere as condições laboratoriais de rede e CPU. A interface mostra o método de simulação quando o relatório o informa.
- **Dados de campo.** O CrUX requer uma chave Google Cloud com a Chrome UX Report API ativa. A consulta tenta a página e, quando esta não tem registo, tenta a origem no mesmo perfil de dispositivo. A interface distingue os dois âmbitos e mostra o período devolvido. Uma falta de dados não é convertida em zero.
- **Pontos de acesso.** A interface aceita uma chave por pedido. Numa instalação de servidor, o administrador pode definir `GOOGLE_PERFORMANCE_API_KEY` no processo da API. O PageSpeed pode também ser consultado sem chave, sujeito ao acesso e à quota do fornecedor.
- **API da aplicação.** `POST /api/v1/organizations/{orgId}/projects/{projectId}/performance/insights` aceita `siteId`, `device` e, opcionalmente, `pageId` e `apiKey`. Usa a sessão e a proteção CSRF existentes. O URL vem do site ou da página autorizada e é enviado sem query nem fragmento. A chave fornecida no formulário dura apenas o pedido.
- **Resultados.** A interface apresenta pontuações Lighthouse, classificações CrUX p75 e recomendações devolvidas pelo fornecedor. Os resultados externos desta versão ficam disponíveis na sessão da página.

[PageSpeed Insights API](https://developers.google.com/speed/docs/insights/v5/get-started) · [CrUX API](https://developer.chrome.com/docs/crux/api) · [Sobre o PageSpeed Insights](https://developers.google.com/speed/docs/insights/v5/about)
