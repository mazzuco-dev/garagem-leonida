# Garagem de Leonida

Catálogo editorial do Refúgio Gamer sobre os veículos de GTA VI. A edição atual reúne 74 marcas e 553 veículos. As fichas de fabricantes dão acesso aos seus veículos, e cada ficha de veículo apresenta fontes e comparações com possíveis inspirações reais.

## Subir com Docker

Na raiz do repositório, crie o arquivo de configuração local caso ele ainda não exista.

```sh
cp -n .env.example .env
```

Defina `PGPASSWORD` no `.env`. Em seguida, inicie o PostgreSQL, a API e o servidor web e aguarde as verificações de saúde.

```sh
docker compose up -d --build --wait
```

Abra o [catálogo local](http://localhost:4010/). Para explorar o conteúdo, siga estes caminhos.

- Acesse o [diretório de marcas](http://localhost:4010/marcas) e selecione um fabricante para ver sua galeria.
- Na [lista de veículos](http://localhost:4010/veiculos), busque por nome ou modelo real e combine marca, classe e notas mínimas de desempenho. Os cinco indicadores do jogo usam uma escala de 0 a 10. Cada filtro considera apenas os veículos com nota publicada naquele indicador. A [busca por Ranchero na Vapid](http://localhost:4010/veiculos?q=Ranchero&marca=vapid) leva ao Ganado.
- Abra a [ficha do Ganado](http://localhost:4010/veiculos/ganado) para consultar os indicadores de desempenho, a ficha técnica e onde encontrar o veículo. O mapa oficial de Leonida reúne as aparições documentadas por região. Cada variante tem sua própria contagem.

O Compose publica apenas a porta web. Para mudar a porta local, ajuste `WEB_PORT` e atualize `SITE_URL` no `.env`. Para encerrar os serviços e preservar o volume do banco, execute `docker compose down`.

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

## Anúncios do Google AdSense

A web oferece anúncios automáticos. O build usa `ADSENSE_PUBLISHER_ID` para incluir a metatag de verificação nas páginas e publicar a autorização do Google em `/ads.txt`. O catálogo carrega o script de anúncios uma vez por documento, após renderizar o conteúdo. Deixe a variável vazia para desativar a integração.

1. Cadastre o domínio público em **Sites** no AdSense. Copie o ID de editor da conta, no formato `pub-` seguido de 16 dígitos.
2. No Coolify, defina `ADSENSE_PUBLISHER_ID` como variável de **build** e refaça o deploy. Com Compose, defina o valor no `.env` e execute `docker compose up -d --build web`.
3. Confira o ID em `/ads.txt` no domínio publicado. Em **Sites**, escolha a verificação pela metatag ou pelo ads.txt e solicite a análise. [Conectar o site ao AdSense](https://support.google.com/adsense/answer/7584263?hl=pt-BR)
4. Atualize a política de privacidade do site com os fornecedores de publicidade e as opções do visitante. Em **Privacidade e mensagens**, configure o consentimento aplicável ao público do site. [Divulgações de privacidade](https://support.google.com/adsense/answer/1348695?hl=pt-BR) · [Gestão de consentimento](https://support.google.com/adsense/answer/13554116?hl=pt-BR)
5. Em **Anúncios**, edite o domínio, ative **Anúncios automáticos** e aplique as configurações. Os formatos e as posições são administrados pela conta. [Configurar anúncios automáticos](https://support.google.com/adsense/answer/9261307?hl=pt-BR)

## Métricas de uso com Google Analytics 4

No Coolify, configure a variável de build `GA4_MEASUREMENT_ID` com o ID do fluxo da Web da propriedade GA4 (formato `G-XXXXXXXXXX`) e refaça o deploy. No Compose, defina o ID no `.env` e execute `docker compose up -d --build web`. Com o campo vazio, as métricas e o aviso de consentimento ficam desativados.

O visitante pode aceitar ou recusar as métricas. O navegador guarda a escolha e só carrega a tag do GA4 após o aceite. O botão **Preferências de métricas**, no rodapé, permite rever a decisão. Ao retirar o aceite, o site desativa a coleta e recarrega a página. A escolha se aplica apenas às métricas do catálogo. [Modo de consentimento básico do Google](https://developers.google.com/tag-platform/security/concepts/consent-mode?hl=pt-br)

Para medir a navegação entre páginas do Angular, habilite as visualizações por mudança no histórico na medição otimizada do fluxo da Web. A tag do GA4 registra essas visualizações automaticamente. [Medição de aplicativos de página única](https://developers.google.com/analytics/devguides/collection/ga4/single-page-applications?hl=pt-br)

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

Use Node.js 24 e npm. Para executar a API fora do Docker, exporte `DATABASE_URL` ou as variáveis `PG*` no terminal da API. Use um PostgreSQL acessível a partir do host. O endereço `db` do Compose só resolve na rede dos contêineres. Sem `API_ORIGIN`, a web usa a API em `http://localhost:3000/api`.

```sh
npm ci
npm exec nx -- run-many -t validate lint build
npm exec nx -- serve api
# Em outro terminal
npm exec nx -- serve web
```

## Conteúdo e publicação

Marcas, veículos, comparações e fontes são editados em [pilot.json](libs/catalog/domain/src/lib/pilot.json). Em `acquisitions`, cada avistamento independente tem um registro e suas fontes. Use `observedAtId` apenas quando essas fontes situarem o veículo na região. Relatos derivados da mesma captura entram no mesmo registro. As coordenadas de `mapLocations` são percentuais a partir do canto superior esquerdo do pôster integral da Rockstar. As fichas também apresentam levantamentos em `mapSurveys`. O mesmo mapa exibe os relatos, os avistamentos com imagem da GTA Base, os locais comunitários e as posições de estacionamento. Cada área apresenta a contagem por tipo de registro. Na compilação, marcadores espelhados pelo GTA Town e pelo Open GTA 6 Map usam uma única base por veículo. As coordenadas de estacionamento foram alinhadas com o pôster e agrupadas por quadrícula. Áreas de busca sem contagem documentada aparecem apenas no texto.

As fichas creditam a fonte de cada levantamento. Os dados do [GTA Town](https://gtatown.com/creators/data) e do [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) são distribuídos sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). O catálogo traduz os rótulos e agrega as posições por área. Indicadores do jogo preservam a escala publicada. Quando a fonte informa velocidade em mph, a ficha também apresenta a conversão arredondada em km/h.

Para conferir o schema, as referências, as imagens e os estados de publicação após uma edição, execute `npm exec nx -- run catalog-domain:validate`.

O build pré-renderiza a entrada e as fichas publicadas. As listagens usam SSR por requisição para preservar filtros na URL. O navegador hidrata o HTML. A API guarda uma versão pública em JSONB por revisão de conteúdo, com inserção idempotente no início da aplicação. Publique web e API da mesma revisão.

## Verificação da aplicação

Com a stack Docker ativa, execute `node tools/smoke.mjs` para verificar por HTTP a conexão com o banco, as fichas, a busca com filtros, as respostas 404, o sitemap e os redirecionamentos do antigo prefixo `/garagem-de-leonida`. O script usa `http://localhost:4010` por padrão. Se alterou a origem, exporte `SITE_URL` no terminal antes de executá-lo. O CI também executa essa verificação pelo Compose.

Para uma consulta rápida, abra a [saúde da API](http://localhost:4010/api/health), o [índice público em JSON](http://localhost:4010/api/index) ou o [sitemap](http://localhost:4010/sitemap.xml).

## Imagens do catálogo

Os emblemas, veículos e fotos de comparação ficam em `apps/web/public/media/marcas`. As fichas mostram os créditos, a fonte e a licença de cada foto. Com `MEDIA_CDN_URL` configurada, o build aponta o catálogo para as URLs públicas correspondentes e usa um hash do arquivo local para versionar o cache. As fotos precisam estar disponíveis na CDN antes de usar essa opção.
