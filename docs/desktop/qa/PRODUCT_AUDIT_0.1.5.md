# Auditoria de produto · SearchAnvil 0.1.5

Revisão dos 13 módulos da visão do produto, com o SearchAnvil Desktop 0.1.4 como ponto de partida. A navegação organiza o trabalho em Workspace, Website Intelligence e Deliverables. O selector de website distingue os dados por domínio dentro de cada projeto.

| Módulo | O que foi encontrado e alterado | Limites da versão |
| --- | --- | --- |
| Projetos e websites | A API suportava vários websites, mas o painel e as listas consultavam apenas o primeiro. A lista global agrega os workspaces acessíveis. O onboarding permite escolher o workspace. O painel permite adicionar, renomear e selecionar websites. Settings mostra membros e permite ao proprietário gerir perfis. | Convites e gestão do ciclo de vida completo de workspaces exigem um fluxo próprio. |
| Crawler | O motor próprio descobre páginas e sitemaps, recolhe respostas e redirecionamentos, guarda resultados e processa tarefas em segundo plano. O painel permite configurar páginas e profundidade, iniciar e cancelar por website. | O limite padrão no motor é 200 páginas. O formulário inicializa a 100 páginas e permite ajustar o limite. |
| SEO Audit Engine | A implementação tem 32 regras independentes para metadados, headings, indexabilidade, links, conteúdos, imagens, sitemaps, HTTP e estrutura. O worker mantém o agrupamento de evidência por página. | A cobertura depende das páginas acessíveis e dos dados que o crawl consegue recolher. |
| Search Health | Pontuação 0–100, categorias, explicação persistida, versão de scoring e evolução nos dados de auditoria. A seleção de website aplica-se ao painel. | Comparações de períodos com versões diferentes precisam de interpretação à luz da metodologia. |
| Forge Priorities | Lista ordenada, prioridade, gravidade, impacto, esforço, páginas afetadas e recomendação. O plano pode ser elaborado a partir destes dados no painel de IA. | Rascunhos têm revisão humana. |
| Page Intelligence | Inventário, filtros, pesquisa, HTTP, indexabilidade, metadados, ligações e ocorrências. A lista está ligada ao website selecionado. | A lista usa o último crawl concluído desse website. |
| Website Performance | Amostragem Chromium com TTFB, LCP e CLS. Acrescentadas contagem, média e máximo dos tempos HTTP do crawler. | Medições laboratoriais e amostra limitada. Faltam INP de campo e análise detalhada dos recursos. |
| Histórico e comparação | Histórico por website e seleção da auditoria de referência. A escolha automática ignora crawls sem pontuação. São apresentados os problemas novos, corrigidos e persistentes. | As duas auditorias têm de pertencer ao mesmo website e ter pontuação. |
| Relatórios e exportação | Lista, detalhe e CSV por website. Corrigido o acesso aos relatórios de websites secundários e a identificação do último comparável com pontuação. | A lista de relatórios mostra os 50 mais recentes. |
| SearchAnvil AI | Resumo executivo, explicação, plano, verificações de conteúdo e evolução. O macOS executa o Qwen3-8B com llama.cpp e ligações IP bloqueadas. O modelo é selecionado localmente e verificado por SHA-256. | IA de apoio com os factos do último resultado. Análise semântica integral do conteúdo, assistente conversacional, skills instaláveis e modelos próprios ficam por implementar. |
| Segurança e fiabilidade | Guardas multi-tenant, sessões, CSRF, SSRF, cancelamento e recuperação. Alterações de perfis requerem proprietário e usam transação serializável para preservar pelo menos um proprietário. | A análise npm identificou quatro avisos moderados e zero altos ou críticos. As correções publicadas exigem atualizações major das dependências afetadas. |
| Desktop | Aplicação ARM64 e atualização manual por substituição do bundle com o mesmo identificador. O runtime local gere serviços e armazenamento. Foi corrigida a escrita de cache do Next.js e fixada a localização dos motores Prisma incluídos para preservar a assinatura da app. | Foi preparado para utilização interna. Auto-update, Intel, Developer ID e notarização ficam por validar em distribuição. |
| Website comercial | Presença comercial, páginas de soluções, apresentação visual do produto, onboarding e metadados de SEO. | A validação desta entrega foi local. Ficam por validar uma demonstração guiada e o ambiente público comercial. |

## Dependências de produção

Avisos moderados confirmados pelo registo npm. [file-type 1](https://github.com/advisories/GHSA-5v7r-6r5c-r473) · [file-type 2](https://github.com/advisories/GHSA-j47w-4g3g-c36v) · [NestJS](https://github.com/advisories/GHSA-36xv-jgw5-4q75) · [minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249)

## Validação do instalador

- **334 testes automatizados**, incluindo 75 E2E da API. Lint, verificação de tipos e compilação passaram.
- As dez fases de QA desktop passaram numa cópia instalada a partir do DMG. Os 11 pontos de recuperação incluíram persistência de páginas, motor de auditoria, escrita da auditoria, desempenho e conclusão.
- A versão 0.1.5 reabriu uma conta e um projeto criados pela 0.1.4 num perfil descartável. Foram testados dois websites no mesmo projeto, navegação e histórico isolado. O IPC do Electron verificou o GGUF e gerou um rascunho real com dados sintéticos e ligações IP bloqueadas.
- Onze rotas do website comercial responderam localmente. Na página inicial foram verificados o slogan, o URL canónico e dados estruturados.
- O DMG passou `hdiutil verify`. A assinatura ad-hoc passou `codesign --verify --deep --strict` antes e após os testes. O Gatekeeper rejeitou a avaliação de distribuição da cópia, compatível com a ausência de Developer ID e notarização.
- Plataforma verificada: Apple Silicon ARM64, macOS 27.2.1. O bundle requer macOS 27.2 ou superior e usa o identificador `pt.pixart.searchanvil`.

Para substituir a versão anterior, fecha a aplicação, abre o DMG e arrasta SearchAnvil para Aplicações. Escolhe **Substituir** e volta a entrar com a conta existente. Para a IA, seleciona o GGUF autenticado em **SearchAnvil AI**. Os pesos são distribuídos separadamente.
