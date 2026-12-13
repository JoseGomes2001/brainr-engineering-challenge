# Contrato da API

O backend é simulado em `src/mock-server` e responde a pedidos `fetch` para caminhos que começam por `/api/`, com uma latência de ~400 ms. Os dados ficam em memória e perdem-se quando a página é recarregada.

Todas as datas usam o formato `YYYY-MM-DD`. "Hoje" é a data local do browser.

> **Nota:** os dois endpoints de negócio foram desenvolvidos por equipas diferentes em alturas diferentes, por isso **os formatos de erro não são iguais**. É uma inconsistência conhecida do backend e não está prevista a sua correção.

---

## `GET /api/products`

Lista de produtos.

**200**
```json
[
  { "code": "PRD-A", "name": "Product A" },
  { "code": "PRD-B", "name": "Product B" },
  { "code": "PRD-C", "name": "Product C" }
]
```

---

## `GET /api/forms?id=<form id>&tenant=<tenant id>`

Descrição de um formulário em JSON, usada pelo frontend para o desenhar. Ids disponíveis: `production-order`, `quality-inspection`.

O `tenant` é opcional. Sem ele, a resposta é o formulário base. Com ele, é o formulário base já junto com as diferenças desse cliente (ver "Formulários por cliente", abaixo). Tenants disponíveis: `fabrica-a`.

**200**
```json
{
  "id": "quality-inspection",
  "title": "Quality Inspection",
  "submitTo": "/api/quality-inspections",
  "fields": [
    { "name": "productCode", "type": "select", "label": "Product", "optionsFrom": { "url": "/api/products", "value": "code", "label": "name" }, "default": "PRD-B", "required": true },
    {
      "name": "result", "type": "select", "label": "Result",
      "options": [{ "value": "APPROVED", "label": "Approved" }, { "value": "REJECTED", "label": "Rejected" }],
      "default": "APPROVED", "required": true
    },
    { "name": "inspectionDate", "type": "date", "label": "Inspection date", "default": "today", "required": true }
  ]
}
```

**Campos do formulário**
- `submitTo`: endpoint para onde o formulário faz `POST`.
- `fields[].name`: a chave enviada no body do pedido, e a que os erros do backend usam para indicar o campo.
- `fields[].type`: o tipo de componente (`select`, `number`, `date`).
- `fields[].options`: opções fixas, `{ value, label }`.
- `fields[].optionsFrom`: em vez de opções fixas, `{ url, value, label }`: o endpoint que devolve as opções e as chaves de cada item a usar como valor e como texto (para `/api/products`: `value: "code"`, `label: "name"`).
- `fields[].default`: valor inicial. `"today"` é substituído pelo frontend pela data local do browser.
- `fields[].required`: o campo é obrigatório no backend. O frontend mostra um `*` no label. Um cliente não pode esconder um campo obrigatório.

**Formulários por cliente**

As diferenças de cada cliente estão em `src/mock-server/forms/tenants.json`, por cliente e por formulário, e só com o que muda:

```json
{
  "fabrica-a": {
    "production-order": {
      "fields": [
        { "name": "quantity", "label": "Quantity (units)", "default": 50 },
        { "name": "shift", "type": "select", "label": "Shift", "options": [...], "default": "MORNING" }
      ]
    }
  }
}
```

Cada diferença identifica o campo pelo `name`:
- se o campo existe na base, as propriedades da diferença substituem as da base, e as outras mantêm-se;
- com `"hidden": true`, o campo é retirado da resposta. Esconder um campo com `required: true` é recusado;
- se o campo não existe na base, é acrescentado no fim.

Um cliente que exista mas não tenha diferenças para aquele formulário recebe o formulário base.

**404**: o formulário não existe
```json
{ "message": "Unknown form: <id>" }
```

**404**: o tenant não existe
```json
{ "message": "Unknown tenant: <tenant>" }
```

---

## `POST /api/production-orders`

Cria uma ordem de produção.

**Pedido**
```json
{ "productCode": "PRD-A", "quantity": 100, "productionDate": "2026-12-11" }
```

**Regras**
- `productCode` tem de existir.
- `quantity` é um número inteiro positivo, no máximo 5000 (capacidade da fábrica).
- `productionDate` não pode ser anterior a hoje.
- Só pode existir uma ordem por produto e por data.

**201 Created**
```json
{ "id": "PO-00001", "productCode": "PRD-A", "quantity": 100, "productionDate": "2026-12-11", "createdAt": "2026-12-11T09:30:00.000Z" }
```

**422 Unprocessable Entity**: erros de validação
```json
{
  "errors": [
    { "field": "quantity", "code": "MAX_CAPACITY", "message": "Quantity exceeds the plant capacity (5000)." },
    { "field": "productionDate", "code": "DATE_IN_PAST", "message": "Production date cannot be in the past." }
  ]
}
```

**409 Conflict**: já existe uma ordem para o produto nessa data
```json
{
  "errors": [
    { "field": null, "code": "DUPLICATE_ORDER", "message": "Production order PO-00001 already exists for this product on 2026-12-11." }
  ]
}
```

Códigos de erro possíveis: `UNKNOWN_PRODUCT`, `INVALID_QUANTITY`, `MAX_CAPACITY`, `INVALID_DATE`, `DATE_IN_PAST`, `DUPLICATE_ORDER`.

---

## `POST /api/quality-inspections`

Regista uma inspeção de qualidade.

**Pedido**
```json
{ "productCode": "PRD-B", "result": "APPROVED", "inspectionDate": "2026-12-11" }
```

**Regras**
- `productCode` tem de existir.
- `result` é `APPROVED` ou `REJECTED`.
- `inspectionDate` não pode ser posterior a hoje.
- Só pode existir uma inspeção por produto e por data.

**201 Created**
```json
{ "id": "QI-00001", "productCode": "PRD-B", "result": "APPROVED", "inspectionDate": "2026-12-11", "createdAt": "2026-12-11T09:30:00.000Z" }
```

**400 Bad Request**: erros de validação
```json
{
  "message": "Validation failed",
  "fieldErrors": { "inspectionDate": "Inspection date cannot be in the future." }
}
```

**409 Conflict**: já existe uma inspeção para o produto nessa data
```json
{ "message": "Product PRD-B already has an inspection (APPROVED) registered on 2026-12-11." }
```

---

## Outras respostas

- **404** `{ "message": "No route for <METHOD> <path>" }` quando o endpoint não existe.
- **500** `{ "message": "Internal server error" }` quando um handler falha.
