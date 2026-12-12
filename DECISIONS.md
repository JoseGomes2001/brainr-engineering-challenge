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

## Submissão com resultado normalizado

**Decisão:** `submitForm(endpoint, values)`, em `src/shared/api/submitForm.ts`, faz o POST e devolve sempre `{ ok: true, data }` ou `{ ok: false, errors }`, já com os erros normalizados. Os formulários deixam de fazer `fetch` e `try/catch` à mão.

**Detalhes:**

- Se o body não for JSON válido (por exemplo, HTML de um 500), fica `null` e o erro mostra o status, em vez de parecer uma falha de rede.
- Sem resposta nenhuma (sem rede, servidor em baixo), devolve "Could not reach the server. Please try again."

## O que ficou por fazer

- Testes próprios da `submitForm`: a lógica difícil está testada no `normalizeErrors`, e o resto fica coberto pelos testes do formulário genérico, que faz o pedido a sério ao mock-server. Faltaria só o caso sem rede.
