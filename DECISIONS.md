# Decisões

## Erros da API normalizados num só formato

Os dois endpoints devolvem erros em formatos diferentes (422 com `errors[]` e 400 com `fieldErrors{}`), e o `docs/api.md` diz que isso não vai mudar.

**Decisão:** uma função pura, `normalizeErrors(status, body)`, em `src/shared/api/submitErrors.ts`, converte qualquer resposta de erro em `{ fieldErrors, formErrors }`. Os formulários só conhecem este formato.

**Porquê:** com centenas de formulários, cada um não pode interpretar o formato de cada endpoint. Um formato novo do backend passa a ser uma alteração num só sítio. Sendo uma função pura, testa-se sem pedidos HTTP.

**Detalhes:**

- Num erro 400 com `fieldErrors`, a mensagem genérica ("Validation failed") não é mostrada, porque os erros por campo já são mais úteis.
- Se um campo tiver vários erros, fica o primeiro. Hoje o backend nunca devolve dois erros para o mesmo campo (as validações de cada campo estão em `else if`), por isso é só uma proteção.
  - Alternativa: guardar todos (`Record<string, string[]>`). Não escolhi porque complica todos os componentes de campo para um caso que o backend hoje não produz.
- Um body que não se reconhece (HTML de um proxy, `null`...) dá uma mensagem genérica com o status.

## Submissão com resultado normalizado

**Decisão:** `submitForm(endpoint, values)`, em `src/shared/api/submitForm.ts`, faz o POST e devolve sempre `{ ok: true, data }` ou `{ ok: false, errors }`, já com os erros normalizados. Os formulários deixam de fazer `fetch` e `try/catch` à mão.

**Detalhes:**

- Se o body não for JSON válido (por exemplo, HTML de um 500), fica `null` e o erro mostra o status, em vez de parecer uma falha de rede.
- Sem resposta nenhuma (sem rede, servidor em baixo), devolve "Could not reach the server. Please try again."

## Formulários descritos em JSON pelo backend

Para chegar a centenas de ecrãs semelhantes, com campos diferentes por cliente e alterações sem deploy, os formulários deixam de ser componentes escritos à mão e passam a ser **dados**.

**Decisão:** cada formulário é um JSON (título, endpoint de submissão e lista de campos) servido pelo backend em `GET /api/forms?id=<form id>`. O frontend só o recebe por `fetch`. O contrato está em `docs/api.md`.

**Detalhes:**

- O `name` de cada campo é a chave exata enviada no body do pedido, e a mesma que o backend usa nos erros. É isso que liga um erro ao campo certo.
- O schema é aceite com verificações mínimas (um tipo de campo desconhecido mostra um aviso nesse campo; opções que não sejam uma lista dão erro). Os erros de submissão são tratados com mais cuidado porque o `docs/api.md` documenta dois formatos inconsistentes; o schema é um contrato novo, desenhado aqui. Num projeto real, validava o schema à entrada (por exemplo, com Zod).
- O id vai na query (`?id=`) e não no caminho (`/api/forms/:id`) porque o router do mock-server só reconhece caminhos exatos. Num backend real seria indiferente.
- Os JSON estão em ficheiros dentro de `src/mock-server/forms`, importados um a um. Com poucos formulários, é o mais claro. Com muitos, a alternativa seria o `import.meta.glob` do Vite. Num backend real viriam de uma base de dados.
- Os dois ecrãs originais foram descritos com os mesmos valores iniciais e textos que tinham, para provar que o formato os reproduz sem mudanças.

## Opções dos selects: fixas ou de um endpoint

**Decisão:** um campo `select` aceita opções fixas (`options`) ou uma fonte (`optionsFrom: { url, value, label }`).

**Porquê:**

- Os produtos mudam (a fábrica acrescenta produtos novos), por isso vêm do `/api/products` e aparecem sem tocar no formulário. O resultado de uma inspeção (`APPROVED`/`REJECTED`) quase nunca muda, por isso fica fixo no JSON. E se mudar, muda-se no JSON, sem deploy.
- O `/api/products` devolve `{ code, name }` e o select precisa de `{ value, label }`. Em vez de alterar o endpoint, o `optionsFrom` diz que chaves usar. O backend pode não ser controlado pela equipa de frontend, e o endpoint pode estar a ser usado noutros sítios. Assim, qualquer endpoint de opções serve, seja qual for o formato.
- `Option` (valores reais) e `OptionsFrom` (nomes das chaves e url) são tipos separados: parecem iguais, mas significam coisas diferentes.
- Cada `select` com `optionsFrom` vai buscar as suas opções (`fetch` num `useEffect`, com limpeza para evitar race conditions). A alternativa era o renderer ir buscar o formulário e todas as opções antes de o desenhar. Não a escolhi porque o renderer passava a ter de saber o que é um `optionsFrom`, um pormenor do select, e cada tipo novo que precise de dados (um autocomplete, por exemplo) obrigava a mexer no renderer.
  - Custo: há dois tempos de espera seguidos (primeiro o formulário, depois as opções). Enquanto as opções carregam, o select mostra "Loading…" e fica desativado.
  - Se o pedido falhar, ou não devolver uma lista, aparece "Could not load the options." por baixo do select, em vez de uma lista vazia sem explicação.

## Valor inicial "today" resolvido no browser

**Decisão:** o JSON usa `"default": "today"`, e o frontend troca-o pela data local do browser.

**Porquê:** o `docs/api.md` diz que "hoje" é a data local do browser. Se o servidor calculasse a data, um utilizador na Nova Zelândia podia receber o dia de ontem ou de amanhã, conforme o fuso do servidor.

## Registo de tipos de campo

**Decisão:** `src/shared/forms/fieldRegistry.tsx` liga cada `type` do JSON a um componente (`number`, `date`, `select`). O `type` no TypeScript é `string`, e não uma lista fechada.

**Porquê:**

- Cada entrada do registo tem o componente e, se o tipo precisar, a sua conversão para o body do pedido (`{ Component, toValue? }`). Para acrescentar um tipo novo (requisito 4), junta-se uma entrada ao registo, com os dois. Por exemplo, uma checkbox teria o seu componente e um `toValue` que transforma o texto em `true`/`false`. O renderer e o `toPayload` não mudam.
- A alternativa, um `switch` no renderer (e outro no `toPayload`), obrigava a mexer no código central de todos os formulários a cada tipo novo.
- Na primeira versão, a conversão do `number` estava num `if` dentro do `toPayload`, o que contradizia a frase acima. Passei-a para o registo; os testes do `toPayload` não mudaram e continuaram verdes, o que confirma que o comportamento ficou igual.
- O JSON vem do servidor e pode mudar sem deploy, por isso pode chegar um tipo que este frontend ainda não conhece. Uma lista fechada no TypeScript estaria a mentir, porque não é verificável em tempo real. Com `string`, o caso de um tipo desconhecido tem de ser tratado: um aviso nesse campo, sem partir o resto do formulário.

## Formulário genérico: estado, submissão e erros

`FormRenderer` vai buscar o schema, prepara os valores iniciais (`initialValues`), desenha cada campo pelo registo e submete com `submitForm`.

**Estado em texto, conversão só nas fronteiras**

- Os campos são controlados: recebem `value` e `onChange` e não guardam o valor. O estado do formulário vive no renderer.
- O estado do formulário guarda texto, porque é o que os inputs do HTML dão. Enquanto se escreve, um campo passa por estados que não são números (vazio, "1." antes do "5"), e assim todos os campos usam as mesmas props (`value: string`, `onChange(string)`).
- A conversão acontece nas fronteiras: à entrada (`initialValues`, que transforma `100` em `'100'` e `"today"` na data local; o `default` é `string | number` porque a quantidade vem como número no JSON) e à saída (`toPayload`, que monta o body do pedido e aplica o `toValue` que o registo define para cada tipo).
- Num campo `number`, a conversão usa `Number` e não `parseInt`, para não alterar às escondidas o que foi escrito (`parseInt('12.5')` daria `12`). Validar que é um inteiro é trabalho do backend. Um campo vazio segue como `null`, e não `0`.

**Onde aparecem os erros**

- Os erros de campo aparecem por baixo do campo a que dizem respeito.
- Os erros gerais (como o duplicado, 409, ou um erro inesperado) aparecem por cima do botão Save, a toda a largura: são do formulário inteiro, e ficam junto à ação que os causou.
- Um campo com erro leva `aria-invalid="true"`: a borda passa à cor de erro e os leitores de ecrã anunciam que o campo é inválido. O estilo usa os tokens do design system da BRAINR (`--semantic-negative-main`, `--borders-form-error`).

**Mudar de separador**

- O `App` desenha `<FormRenderer key={screen} formId={screen} />`. A `key` faz o React criar um renderer novo a cada separador: os valores, os erros e o "Saved" de um formulário não passam para o outro, e o formulário antigo não fica visível enquanto o novo carrega.

## Testes

As conversões e a normalização dos erros estão em funções puras, testadas sem React nem pedidos HTTP. A `submitForm` é testada com o `fetch` substituído. O renderer é testado de ponta a ponta contra o mock-server, por `fetch`, como na app.

- `normalizeErrors`: os dois formatos de erro, os dois conflitos (409), vários erros no mesmo campo, um item sem mensagem e um body desconhecido.
- `initialValues`: a conversão de números para texto, um campo sem default e o `"today"`. O relógio é congelado para o resultado não depender do dia em que o teste corre. O teste da meia-noite corre no fuso de Auckland (`vi.stubEnv('TZ', ...)`), porque em Lisboa, no inverno, a hora local é igual a UTC e o teste não apanharia o erro. Confirmei que fica vermelho com a versão errada (`toISOString`).
- `toPayload`: número, campo vazio, decimais e campos de texto. Foram estes testes que permitiram passar a conversão para o registo sem mudar o comportamento.
- `submitForm`: sem rede (o `fetch` a falhar com `TypeError`, como no browser), devolve `ok: false` com "Could not reach the server. Please try again.". O `fetch` é substituído com `vi.spyOn` e reposto no fim de cada teste, para não afetar os outros. Os caminhos com resposta passam por ela nos testes do `FormRenderer`.
- `FormRenderer`: grava uma ordem de produção; um erro 422 aparece dentro do campo certo (procurado dentro do `label` do campo, que fica com `aria-invalid="true"`); um 409 aparece como erro geral (fora de qualquer `label`); um formulário inexistente mostra o erro do 404.
- O teste original do `ProductionOrderForm` passou para o renderer, junto com a remoção dos dois formulários escritos à mão.
- Depois de cada ação assíncrona, os testes usam `findBy...` (que espera), e não `getBy...`, para não ficarem instáveis.

## Campos diferentes por cliente (planeado)

**Decisão:** o backend guarda um JSON base por formulário e só as diferenças de cada cliente, e junta-os antes de responder.

**Porquê:** com centenas de clientes, um JSON completo por cliente repetiria quase tudo. Juntar no servidor faz com que o frontend receba só o formulário final e não fique a saber os campos dos outros clientes.

## O que ficou por fazer

- Campos por cliente (requisito 2): decidido, mas ainda não implementado (ver "Campos diferentes por cliente", acima).
- Cache das opções por URL: hoje, dois campos com o mesmo `optionsFrom`, ou voltar a um separador, repetem o pedido.
- Validação completa do schema recebido (por exemplo, com Zod).
- Testes isolados dos componentes de campo, sobretudo o carregamento e o erro das opções do `select`.
