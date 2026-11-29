# SearchAnvil Desktop 0.1.4 — correção de auditorias

## Problema

Duas recolhas de quatro páginas terminaram com o estado `COMPLETED`, mas as auditorias ficaram em `AUDIT FAILED`, sem pontuação Search Health. A base de dados rejeitou várias ocorrências da mesma regra para uma única página devido à restrição de unicidade por `auditIssueId` e `pageId`.

## Correção

O worker agrupa as ocorrências de cada regra por página antes de calcular a prioridade e a pontuação e antes de escrever na base de dados. Quando uma página tem vários achados da mesma regra, a ocorrência guarda todos os detalhes em `evidence.findings`. A contagem de páginas afetadas usa páginas distintas. A correção mantém a transação que publica ocorrências, pontuação e conclusão da auditoria em conjunto.

## Verificação

- O teste de regressão identifica dois links internos quebrados na mesma página, guarda a evidência de ambos numa ocorrência e confirma que a auditoria gera uma pontuação.
- A suíte automatizada passou 330 testes, incluindo 74 testes de integração da API. A compilação, o lint e a verificação de tipos do worker passaram.
- As duas auditorias locais foram reprocessadas a partir das páginas já guardadas. Ambas terminaram com Search Health de 98/100.
- A app 0.1.4 para Apple Silicon passou duas auditorias de teste, comparação, recolha de métricas, exportação CSV e relançamento. A imagem DMG e a presença do worker corrigido foram verificadas localmente.

Este é um build interno para Apple Silicon. A assinatura Developer ID e a notarização continuam fora do âmbito desta correção.
