# Anvil UI · SearchAnvil Desktop 0.1.8

A migração retomou depois da aprovação do piloto. A shell, a tipografia, os temas e os estados semânticos do Anvil UI são partilhados pelos módulos do projeto. A preferência de tema aplica-se também às rotas desktop fora do projeto. A vista de pesquisa usa a tabela reutilizável do piloto com a paginação existente.

| Área | Alteração |
|---|---|
| Forge Priorities | Fila de resultados com filtros persistentes durante a seleção de uma ocorrência. A evidência, a recomendação e as páginas afetadas são apresentadas ao lado. A ligação para o detalhe completo continua disponível. |
| Website Architecture | Grafo por profundidade com filtro de URL e limite de profundidade. Os nós podem ser selecionados no gráfico ou pela lista de URLs. O painel identifica o URL, HTTP e profundidade e permite abrir o detalhe da página. |
| Content Studio | Área de escrita com métricas e exportação existentes e agrupamentos de keywords numa coluna de referência. Os agrupamentos continuam a depender de uma importação. |
| Monitoring Center | Indicadores calculados a partir da agenda e das execuções disponíveis, com eventos, edição da agenda e histórico de páginas. |
| Pesquisa, backlinks e reporting | Tabelas de observações com a densidade do Anvil UI e a paginação existente. |
| Restantes módulos | Aplicação da shell, superfícies semânticas, estilos de tabelas, cabeçalhos, links e estados partilhados. As vistas mantêm os controlos e os dados da funcionalidade existente. |

O grafo aplica os filtros à amostra devolvida pela API. A monitorização depende do worker, e os módulos de pesquisa continuam a distinguir dados importados de dados observados no crawl. Os fornecedores externos, a localização completa da interface e os controlos avançados de produtividade mantêm a cobertura descrita no catálogo e no roteiro.

## Validação do DMG

O DMG Apple Silicon foi montado e a app foi copiada para uma pasta de Aplicações descartável em macOS 27.2.1. A assinatura e o checksum foram verificados. A aplicação arrancou num perfil novo e abriu um projeto previamente criado pela 0.1.7 num perfil descartável. O instalador tem assinatura local e está por notarizar.

- 367 testes do repositório, incluindo 82 E2E da API, e compilação de produção concluídos.
- 20 destinos da navegação do projeto abertos a 960 × 720 no tema claro, sem overflow horizontal da área principal. Capturas revistas dos quatro fluxos prioritários no tema escuro e de três no tema claro.
- Validadas a seleção de um diagnóstico, a filtragem e a inspeção do grafo, as métricas do editor, a pesquisa no histórico de monitorização e o foco da paleta.
- Dois crawls no site de demonstração `quotes.toscrape.com` concluíram com 182 e 214 páginas. Ambas as auditorias registaram 94/100. Confirmadas comparação, amostra de desempenho, exportação CSV e persistência depois de reiniciar.
- A primeira execução multipágina revelou uma leitura prematura da amostra no script de QA. A repetição aguardou o resultado real da API e passou. A suíte também verificou recuperação do worker e arranque do Chromium integrado.

As capturas e os logs encontram-se em `output/anvil-ui-0.1.8/`. A prova da versão 0.1.8 confirmou a disponibilidade do painel de IA. A inferência com um modelo local e a auditoria WCAG de todas as rotas ficaram fora deste ensaio.
