# Garagem de Leonida

Catálogo editorial de veículos e marcas. A ficha piloto reproduz o layout da Vapid com componentes Angular próprios, ilustrações locais e comparação com o Ford Ranchero 1970.

## Subir com Docker

Copie a configuração e defina uma senha em `PGPASSWORD` no arquivo criado.

```sh
cp .env.example .env
docker compose up -d --build
```

Abra [a ficha da Vapid](http://localhost:4000/garagem-de-leonida/marcas/vapid) ou [a entrada do catálogo](http://localhost:4000/garagem-de-leonida). O Compose aguarda o PostgreSQL e a API antes de iniciar o servidor web. Apenas a porta web é publicada. `docker compose down` preserva o volume do banco.

### Banco externo e domínio

Configure `DATABASE_URL` ou informe `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` e `PGPASSWORD`. A API precisa de acesso a um banco existente e de permissão para criar a tabela de versões do catálogo. Para usar um PostgreSQL externo, suba apenas a configuração principal.

```sh
docker compose -f compose.yaml up -d --build
```

Defina `SITE_URL` com a origem pública do site para o sitemap e a lista de hosts do SSR. `WEB_PORT` controla a porta no host. Em produção, termine o HTTPS no proxy que encaminha as requisições à web.

Para testar no celular conectado à mesma rede, defina `WEB_BIND=0.0.0.0` e `SITE_URL=http://IP-DO-COMPUTADOR:4000` no arquivo `.env`. Reaplique `docker compose up -d` e abra essa origem no navegador do celular.

## Organização do workspace

| Projeto Nx                   | Responsabilidade                                                      |
| ---------------------------- | --------------------------------------------------------------------- |
| web                          | Servidor Angular, roteamento, metadados e hidratação                  |
| api                          | Controllers NestJS, endpoints públicos e saúde do banco               |
| catalog-feature              | Entrada, catálogos, filtros e fichas                                  |
| catalog-ui                   | Busca, painéis e imagens                                              |
| catalog-data-access-http     | Carregamento dos dados e transferência entre SSR e navegador          |
| catalog-domain               | Contratos, conteúdo versionado, projeções públicas e ranking da busca |
| catalog-data-access-postgres | Publicação transacional e leitura das versões em PostgreSQL           |

As bibliotecas do domínio ficam em `libs/catalog`. Importe cada uma por seu ponto de entrada `@garage/catalog/<camada>`. Cada componente Angular reúne classe, template e estilos próprios em sua pasta. O ESLint aplica `@nx/enforce-module-boundaries` nos apps e nas libs. As tags `scope:web`, `scope:api` e `scope:shared` isolam plataformas. As tags `type:*` definem as dependências permitidas entre camadas em `eslint.config.mjs`.

As skills oficiais de [Angular](https://github.com/angular/skills/tree/8be7db32d66e643c5e8e2a871dedd44435df6b7a) e [NestJS](https://github.com/nestjs/agent-skills/tree/bbcc011bd4b90fa5d7408a0e9966ea8c4eaf09f2) estão instaladas em `.agents/skills`.

## Desenvolvimento

Use Node.js 24 e npm. Com PostgreSQL acessível, exporte as variáveis de conexão no terminal da API. Sem `API_ORIGIN`, a web usa a API em `http://localhost:3000/api`.

```sh
npm ci
npm exec nx -- run-many -t validate lint build
npm exec nx -- serve api
# Em outro terminal
npm exec nx -- serve web
```

O arquivo `libs/catalog/domain/src/lib/pilot.json` é a origem editorial. O build pré-renderiza a entrada e as fichas publicadas. As listagens usam SSR por requisição para preservar filtros na URL. O navegador hidrata o HTML. A API guarda uma versão pública em JSONB por revisão de conteúdo, com inserção idempotente no início da aplicação. Publique web e API da mesma revisão.

A busca global leva à listagem de veículos. Experimente `/garagem-de-leonida/veiculos?q=Ranchero`. O sitemap está em `/sitemap.xml` e a saúde da API em `/api/health`. A validação do catálogo confere o schema, referências, imagens e estados de publicação antes do deploy. As imagens e observações do piloto vêm do mockup e precisam de revisão editorial para publicação como evidência de jogo.

Com a stack ativa, execute `node tools/smoke.mjs` para conferir o PostgreSQL, o fluxo de comparação, a busca e o 404 via HTTP. O CI também executa essa verificação pelo Compose.

## Fabricantes e mídia no Cloudflare R2

Cada fabricante publicada tem pelo menos um veículo com fonte identificada e um arquivo `logo.webp`. As imagens de veículos e variantes usam o nome do modelo em snake_case. Os emblemas vêm da interface de GTA VI. Quando o emblema está em pesquisa, a pasta da marca recebe o ícone editorial de interrogação. As fichas incluem as fontes das imagens e dos modelos. [Catálogo de veículos do jogo](https://sixstarmods.com/wiki/vehicles/).

Para publicar as imagens, associe um domínio personalizado ao bucket R2, ative-o e informe sua origem HTTPS em `MEDIA_CDN_URL`. Preencha `R2_BUCKET`, `R2_ACCOUNT_ID`, `AWS_ACCESS_KEY_ID` e `AWS_SECRET_ACCESS_KEY` no ambiente do publicador ou no arquivo local `.env`. As credenciais precisam de acesso de escrita no bucket escolhido. [Domínios personalizados no Cloudflare R2](https://developers.cloudflare.com/r2/buckets/public-buckets/).

```sh
npm ci
node --env-file-if-exists=.env tools/media-cdn.mjs publish
docker compose up -d --build --wait
```

O publicador envia somente as imagens do catálogo, com tipo WebP e cache de uma hora, e confere o SHA-256 dos bytes entregues pelo domínio público. Os arquivos ficam em `garagem-leonida/<marca>/`, com pastas e arquivos em snake_case, por exemplo `garagem-leonida/vapid/logo.webp` e `garagem-leonida/vapid/ganado.webp`. O bucket deste projeto é `refugio` e o domínio público é `https://bucket.refugiogamer.com`. O parâmetro de consulta `v` identifica a versão pelo hash do conteúdo e muda quando a imagem é atualizada. O build usa a mesma regra no HTML pré-renderizado, nos metadados e na API. Para desenvolvimento sem conta Cloudflare, deixe `MEDIA_CDN_URL` vazio e o servidor local entrega os arquivos.

As imagens dos veículos reais ficam em `garagem-leonida/<marca>/comparacoes/`. Para publicar e verificar apenas essas imagens, execute `node --env-file=.env tools/media-cdn.mjs publish --comparacoes`. A ficha apresenta a fonte da fotografia, o crédito e a licença. Quando falta uma foto revisada, a comparação continua disponível em texto. As variantes identificam o modelo-base usado na análise.
