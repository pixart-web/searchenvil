# Design decisions

- Retain Next.js, Electron, the existing UI primitives and local fonts. Reuse Inter to avoid a new font dependency.
- Keep the existing backend routes and data semantics. Reuse the page detail query and component for the inspector.
- Use native HTML dialog, table, range-capable CSS resize and meter primitives. The overview uses the existing scored audit history and a text-labelled issue distribution.
- Pilot table sorting applies to the displayed page. Server-side pagination and search remain authoritative. Column pinning, multiselect and saved views are follow-up work.
- Theme controls currently apply to the project shell. Complete localization, cross-module theme review, favorites, notifications, URL search in the palette and per-module keyboard commands belong to later phases.
- Avaliação de ferramentas. O catálogo oficial foi consultado para o fluxo de skills. O UI/UX Pro Max disponibiliza pesquisa em catálogos por um script Python, que não era necessária para esta implementação. Foram usadas as skills locais de redesign e Playwright, sem acrescentar instaladores ou dependências ao repositório. [OpenAI Skills](https://github.com/openai/skills) · [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/src/ui-ux-pro-max/templates/base/skill-content.md)
