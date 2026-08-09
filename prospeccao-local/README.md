# Prospecta Local

MVP de uma ferramenta de prospecção: o usuário informa sua localização,
escolhe uma categoria de negócio (dentista, barbearia, lanchonete...) e
recebe uma lista de estabelecimentos da região sinalizando quais **não têm
site e/ou Instagram** — os leads mais interessantes para quem vende sites,
redes sociais ou marketing digital.

## Como rodar

Não há build nem dependências. É um site estático (HTML/CSS/JS puro):

```bash
cd prospeccao-local
python3 -m http.server 8000
# abra http://localhost:8000
```

Ou publique a pasta diretamente no GitHub Pages / Netlify / Vercel.

## Fluxo

1. **Localização** — botão para usar geolocalização do navegador (com
   geocodificação reversa via [Nominatim/OpenStreetMap](https://nominatim.org/),
   sem necessidade de chave de API), ou digitação manual de cidade/bairro
   como alternativa.
2. **Categoria** — grade de categorias comuns + campo livre para digitar
   qualquer outra.
3. **Resultados** — lista de estabelecimentos com selos "Sem site" / "Sem
   Instagram", filtros rápidos, e botão para copiar os dados do lead.

## Dados: hoje é mock, amanhã é a API real

Os dados exibidos são **gerados localmente** (`js/mockData.js`) só para
validar o produto sem custo. O ponto de integração fica isolado em uma
única função, em `js/app.js`:

```js
async function buscarEstabelecimentos(categoriaId, categoriaLabel, bairro) {
  // hoje: gerarEstabelecimentosMock(...)
  // amanhã: chamada ao seu backend, que consulta a Google Places API
}
```

### Migrando para a Google Places API

1. Crie um projeto no Google Cloud, ative a **Places API** e gere uma chave
   com billing habilitado (há cota gratuita mensal).
2. **Nunca** coloque essa chave no frontend — crie um backend simples (ex:
   uma function serverless) que receba `lat`, `lng` e `categoria`, chame o
   endpoint *Nearby Search* da Places API, e devolva só os campos
   necessários (`name`, `formatted_address`, `formatted_phone_number`,
   `website`).
3. Um estabelecimento sem o campo `website` preenchido é um forte candidato
   a "sem site". Instagram não vem pronto na resposta do Google — para
   detectar isso de forma confiável é necessário um passo extra de busca
   (ex: Custom Search API) ou checagem manual.
4. Troque o corpo de `buscarEstabelecimentos` para chamar esse backend e
   mapear a resposta para o mesmo formato usado hoje: `{ nome, categoria,
   endereco, telefone, distanciaKm, hasSite, hasInstagram }`.

Nenhuma outra parte do app (UI, filtros, renderização) precisa mudar.
