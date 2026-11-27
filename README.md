# Garagem de Leonida

Catálogo editorial de veículos e marcas. A ficha piloto reproduz o layout da Vapid com componentes Angular próprios, ilustrações locais e comparação com o Ford Ranchero 1970.

## Subir com Docker

Copie a configuração e defina uma senha em `PGPASSWORD` no arquivo criado.

```sh
cp .env.example .env
docker compose up -d --build
```

Abra [a ficha da Vapid](http://localhost:4010/marcas/vapid) ou [a entrada do catálogo](http://localhost:4010/). O Compose aguarda o PostgreSQL e a API antes de iniciar o servidor web. Apenas a porta web é publicada. `docker compose down` preserva o volume do banco.

### Banco externo e domínio

Configure `DATABASE_URL` ou informe `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` e `PGPASSWORD`. A API precisa de acesso a um banco existente e de permissão para criar a tabela de versões do catálogo. Para usar um PostgreSQL externo, suba apenas a configuração principal.

```sh
docker compose -f compose.yaml up -d --build
```

Defina `SITE_URL` com a origem pública do site para o sitemap e a lista de hosts do SSR. Em produção, configure o proxy para encaminhar o tráfego para a porta interna 4000 de `web`. O Compose publica a porta externa `4010` do host e encaminha para a porta `4000` do contêiner. Ajuste `WEB_BIND` para escolher a interface de rede.

Para testar no celular conectado à mesma rede, defina `WEB_BIND=0.0.0.0` e `SITE_URL=http://IP-DO-COMPUTADOR:4010` no arquivo `.env`. Reaplique `docker compose up -d` e abra essa origem no navegador do celular.

## Deploy no Coolify

1. Disponibilize a revisão desejada em uma branch Git acessível ao Coolify e aponte o DNS do site para o servidor.
2. Crie uma aplicação a partir desse repositório, escolha **Docker Compose**, mantenha a raiz como diretório de build e selecione `/compose.yaml`. Esse arquivo sobe `web` e `api` e publica a porta `4010` do servidor. Essa porta precisa estar disponível.
3. Provisione um PostgreSQL acessível pela API. Cadastre a conexão em `DATABASE_URL` como variável de execução, com usuário autorizado a criar a tabela `garage_releases`. Para um banco separado no mesmo servidor Coolify, conecte os recursos à mesma rede e use o hostname interno do banco. Se o painel atribuir outro hostname à API nessa rede, ajuste `API_ORIGIN` para `http://<hostname-da-api>:3000/api`.
4. Configure `SITE_URL` em execução com a origem pública, por exemplo `https://garagem.exemplo.com`. Em **Domains**, selecione o serviço `web` e informe `https://garagem.exemplo.com:4000`. O navegador acessa o domínio em HTTPS e o proxy encaminha para a porta 4000 do contêiner.
5. Para utilizar as imagens já publicadas, configure `MEDIA_CDN_URL=https://bucket.refugiogamer.com` como variável de build. Com o campo vazio, a aplicação serve os WebP incluídos na imagem Docker.
6. Clique em **Deploy** e confira `/api/health` e `/marcas/vapid` no domínio público.

[Docker Compose no Coolify](https://coolify.io/docs/applications/builds/docker-compose) · [PostgreSQL no Coolify](https://coolify.io/docs/databases/postgresql)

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

A busca global leva à listagem de veículos. Experimente `/veiculos?q=Ranchero`. O sitemap está em `/sitemap.xml` e a saúde da API em `/api/health`. A validação do catálogo confere o schema, referências, imagens e estados de publicação antes do deploy. As imagens e observações do piloto vêm do mockup e precisam de revisão editorial para publicação como evidência de jogo.

Com a stack ativa, execute `node tools/smoke.mjs` para conferir o PostgreSQL, o fluxo de comparação, a busca e o 404 via HTTP. O CI também executa essa verificação pelo Compose.

## Imagens do catálogo

Os emblemas, veículos e fotos de comparação ficam em `apps/web/public/media/marcas`. As fichas mostram os créditos, a fonte e a licença de cada foto. Com `MEDIA_CDN_URL` configurada, o build aponta o catálogo para as URLs públicas correspondentes e usa um hash do arquivo local para versionar o cache. As fotos precisam estar disponíveis na CDN antes de usar essa opção.
