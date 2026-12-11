# Decisões

## Erros da API normalizados num só formato

Os dois endpoints devolvem erros em formatos diferentes (422 com `errors[]` e 400 com `fieldErrors{}`), e o `docs/api.md` diz que isso não vai mudar.

**Decisão:** uma função pura, `normalizeErrors(status, body)`, em `src/shared/api/submitErrors.ts`, converte qualquer resposta de erro em `{ fieldErrors, formErrors }`. Os formulários só conhecem este formato.

**Porquê:** com centenas de formulários, cada um não pode interpretar o formato de cada endpoint. Um formato novo do backend passa a ser uma alteração num só sítio. Sendo uma função pura, testa-se sem pedidos HTTP.

**Detalhes:**

- Num erro 400 com `fieldErrors`, a mensagem genérica ("Validation failed") não é mostrada, porque os erros por campo já são mais úteis.
- Se um campo tiver vários erros, fica o primeiro: costuma ser o mais básico e o primeiro que o utilizador tem de resolver.
  - Alternativa: guardar todos (`Record<string, string[]>`). Não escolhi porque complica todos os componentes de campo para um caso que o backend hoje não produz.
- Um body que não se reconhece (HTML de um proxy, `null`...) dá uma mensagem genérica com o status.
