# QA do piloto

## Ambiente

Mac Apple Silicon, Chromium distribuído pelo SearchAnvil e build Next.js em modo desktop. O ensaio visual usa respostas de teste determinísticas, alimentadas pelo crawl de demonstração de 214 URLs e observações anteriores do mesmo site. Os endpoints de navegação foram reproduzidos no browser sem interferir com o perfil real.

## Cobertura

- Baseline em 1440 × 900 para overview, auditorias e inventário.
- Piloto em 1440 × 900 escuro e em 1280 × 800 claro, com navegação nos três fluxos também a 960 × 720, 1920 × 1080 e 2560 × 1440.
- Pesquisa e paginação do inventário, inspeção contextual, ajuste de largura por controlo de teclado e fecho com Escape.
- Paleta de comandos, pesquisa por teclado, navegação para auditorias e painel de atividade.
- Estado vazio por filtro sem resultados e estado de erro da consulta de páginas.
- Verificação de contraste e regras WCAG 2.x A/AA pelo axe-core nas vistas piloto verificadas. Corrigido contraste insuficiente nos títulos de categoria do overview claro.
- Suite do repositório com serviços descartáveis, 367 testes incluindo 82 E2E da API, build e análise estática.

Capturas e logs da execução local em `output/anvil-ui/`. O teste de browser caracteriza o frontend desktop, com empacotamento final, interação com IA, testes de leitor de ecrã, medição comparativa de performance e cobertura visual das restantes rotas reservados para a fase seguinte.
