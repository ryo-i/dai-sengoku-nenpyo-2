# テストとカタログ

変更のたびに、テスト、Swagger、Storybook を全部は更新しない。種類ごとに足す。

## 観点

- 直した不具合は、再発したら落ちるテストを同じ変更で足す。
- クエリや入力を足したら、正常系と一緒に不正値の 400 を見る。
- title、description、OGP の規則を変えたら、その規則の単体か画面の E2E を直す。
- 操作できる要素は、見た目の class ではなく role と名前で取る。
- 画面や API を足すか、URL・公開範囲を変えたら、同じ変更で `architecture.md` のパス、`local.md` の URL 表、`deploy.md` の公開 API 一覧を直す。スターター由来の題名は残さない。

## バックエンドの Jest

seed のように、HTTP の入口が無い変更は単体だけにする。`src/**/*.spec.ts` は `npm test` で走る。

HTTP の API を足すときと、URL、返す JSON、ステータスを変えるときは、単体と E2E の両方を書く。単体は Controller や Service、問い合わせの規則なら Repository を見る。E2E は `apps/backend/test/` で、アプリを起動してそのルートのステータスと JSON を見る。足したルートの E2E は同じ変更に入れる。画面が使う API も、単体だけでは足りない。Prisma はモックし、実データベースには繋がない。テストを速く保ち、手元の DB の有無で結果を変えないためである。問い合わせの形は Repository の単体で見る。ルートの E2E 漏れは、既存テストが通ると CI では落ちない。

## フロント

部品とフックは Vitest の単体にする。いまの対象は `Persons`、`usePersons`。画面を足したら、同じ変更で表示部品（`*View`）、取得フック、読み込みとエラーを出すラッパーの Vitest を足す。Playwright の E2E は、人物一覧を開くのように、ユーザーが通る流れを足したときに書く。表示専用の部品を1つ足すだけでは書かない。画面を足したら、対応する `e2e/*.spec.ts` を足す。同じ変更で、その画面の表示部品（`*View`）の Storybook も足す。Playwright はコミットでは走らせず、push と pull request の CI で走る。画面の E2E は API を差し替え、起動中の本物の応答は使わない。手元でバックエンドが動いていてもいなくても同じ結果にする。Vitest の漏れは、既存テストが通ると CI では落ちないので、画面追加のときに確認する。

## Swagger

URL、リクエスト、レスポンス、ステータスコードが変わったときに更新する。手では書かず、Controller と DTO から生成する。変えたあとは `npm run generate:api` で、OpenAPI とフロントの型を出す。seed や Repository の中だけの修正では走らせない。

フロントの API 型は `features/*/types/` で `src/lib/openapi.d.ts` から再エクスポートする。OpenAPI を出したあと、同じフィールドを手で書かない。`src/lib/feature-api-types.test.ts` が、types ファイルが生成型を読んでいることを見る。

## Storybook

表示専用コンポーネントの見た目や、loading、error、データあり、空、のような状態が変わったときにストーリーを足す。API、seed、データ取得のフックだけでは足さない。

画面を足したら、API を呼ばない表示部品にストーリーを付ける。いまの対象は `PersonsView`、`PersonsStatus`。`Persons` のように取得するラッパーは付けない。

既存ストーリーの部品を直したら、`npm run storybook` で描画できることを見る。CI は `npm run build:storybook --workspace=apps/frontend` でビルドできることを見る。
