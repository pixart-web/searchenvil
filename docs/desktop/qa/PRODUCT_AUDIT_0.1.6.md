# SearchAnvil Desktop 0.1.6 · Diagnóstico técnico

A versão estende a cobertura do Site Audit comparado no inventário Semrush. As quatro verificações usam apenas dados do crawl, sem subscrições nem chamadas a fornecedores externos.

| Funcionalidade | Implementação e limite |
| --- | --- |
| Conteúdo principal repetido | Compara assinaturas SHA-256 de texto normalizado entre URLs indexáveis do mesmo crawl. Exclui elementos comuns de navegação e texto curto, limita a evidência apresentada e não guarda o corpo para este diagnóstico. A deteção é de igualdade exata. |
| Viewport móvel | Deteta falta de uma configuração `width=device-width` na página HTML. O aviso é um indicador de configuração que merece validação visual. |
| Declaração hreflang inválida | Sinaliza o formato da etiqueta e destinos HTTP(S) em falta ou inválidos nas primeiras 100 declarações HTML do cabeçalho. |
| Hreflang sem referência de retorno | Compara declarações observadas no mesmo crawl. Destinos externos, não inspecionados ou com declarações truncadas ficam fora da verificação de reciprocidade. |

Os resultados aparecem em Forge Priorities, no detalhe da página, no histórico e no fluxo de relatórios existente. Page Intelligence mostra os sinais móveis e as variantes de idioma. Auditorias antigas mantêm resultados anteriores. A migração acrescenta uma coluna opcional e as novas regras só avaliam páginas com evidência recolhida. A versão das regras passou a 2026.2. A fórmula de pontuação mantém-se, pelo que a cobertura adicional deve ser tida em conta ao comparar auditorias antigas com novas.

A revisão acompanhou parser, dados persistidos, agregação por URL, isolamento existente, API, interface, migração e instalação. A construção não acrescenta dependências de produção.

## Construção e dependências

A versão transitiva de `cross-spawn` foi atualizada para 7.1.0, corrigindo dois avisos específicos de Windows identificados na análise de produção. A repetição da análise reportou zero avisos críticos, zero altos e cinco moderados. As fontes da interface passaram a ser empacotadas com as respetivas licenças OFL, permitindo construir a interface sem descarregar fontes durante a compilação.

- [Aviso crítico de cross-spawn](https://github.com/advisories/GHSA-ghv9-86vm-4v8m)
- [Aviso alto de cross-spawn](https://github.com/advisories/GHSA-m6qr-m48x-3xhh)

## Limites de cobertura

A comparação abrange o diagnóstico técnico com evidência recolhida pelo próprio crawler. A semelhança aproximada de texto, testes visuais da responsividade, `hreflang` em sitemaps e cabeçalhos HTTP, e reciprocidade entre domínios fora do crawl ficam fora destas regras. Ferramentas de pesquisa concorrencial com índices externos de palavras-chave, tráfego e backlinks continuam fora desta versão.

## Validação do código e da instalação

- Lint, verificação de tipos, compilação e 339 testes automatizados passaram. A contagem inclui 75 testes de ponta a ponta da API com uma base PostgreSQL e uma instância Redis descartáveis.
- O DMG arm64 passou a verificação de integridade. A aplicação copiada de uma montagem só de leitura passou a verificação estrita da assinatura e foi executada em Apple Silicon com macOS 27.2.1.
- A atualização de um perfil descartável da 0.1.5 abriu o projeto existente na 0.1.6 e criou uma cópia de segurança automática antes da migração. Foram também verificados o isolamento do histórico entre sites, a persistência após relançar e a inferência local com um modelo real.
- Foram concluídas duas auditorias a example.com na aplicação instalada. O teste abriu detalhes de problemas e páginas, comparou as auditorias, confirmou métricas de desempenho e verificou o CSV exportado.
- Um site de teste local reproduziu os quatro novos avisos. O teste confirmou os resultados na base de dados, na API autenticada, no detalhe da página e no CSV.
- A aplicação recuperou de interrupções em 11 pontos do pipeline, incluindo descoberta, crawl, persistência, cálculo da auditoria, desempenho e conclusão. O teste confirmou o encerramento dos serviços anteriores e a reabertura dos dados persistidos. A bateria também reproduziu contenção de porta e verificou o relançamento imediato.

O DMG destina-se a testes internos em Macs Apple Silicon com macOS 27.2 ou superior. A assinatura é ad hoc e a distribuição carece de notarização da Apple.
