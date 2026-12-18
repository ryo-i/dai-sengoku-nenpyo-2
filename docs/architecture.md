# アーキテクチャ

いま動いている画面と API は、人物の一覧と登録です。年表の時代、場所、勢力は [design/policy.md](design/policy.md) で設計していて、まだこのコードには入っていません。

## バックエンド

機能モジュールの中を、プレゼンテーション層、ドメイン層、データアクセス層に分けます。Prisma はデータアクセス層だけが使います。機能をまたいで使う例外処理、検証、データベース接続は `common` や専用のモジュールに置き、他の機能の Service や Repository の中は import しません。HTTP の形は Controller、ユースケースは Service、問い合わせの形は Repository に置きます。Prisma の型は Repository の外に出しません。他の機能が必要なら、そのモジュールが公開した Service だけを使います。

```
PersonsController → PersonsService → PersonsRepository → Prisma
```

- `persons/persons.controller.ts` : エンドポイント
- `persons/dto/` : リクエストとレスポンスの DTO。Swagger と class-validator を付ける
- `persons/persons.service.ts` : ユースケース
- `persons/person.ts` : ドメイン型
- `persons/persons.repository.ts` : Prisma
- `app.controller.ts` : ルートメッセージ
- `common/filters/global-exception.filter.ts` : 共通の例外処理

## フロントエンド

Next.js の App Router はルーティングと metadata（OGP）に使います。人物一覧はブラウザから API を呼びます。

画面の機能は `features/persons/` にまとめます。feature をまたぐ UI は `components` に置き、そこから feature を import しません。`features` 同士は import しません。ページは各 feature の `index` だけを使います。サーバーで metadata を取るときだけ、`"use client"` の外にある API を直接 import します。

title と description はページの metadata に置きます。`og:title` と `og:description` も同じ文にします。画面の見出しと title は同じでなくてよいです。条件が URL にある一覧は、`generateMetadata` がパスとクエリから title と description を作ります。件数は使いません。ページ番号と、何件中の何件かは画面に残し、title と description には入れません。URL に名前が無い1件のページは、`generateMetadata` が API から名前を取ります。文章が決まっているページは metadata に直接書きます。

```
Page → Feature（Component / Hook / API） → 共通 axios クライアント
```

- `app/layout.tsx` : ルート layout。`lang="ja"`、サイト名の metadata
- `app/page.tsx` : ページ（Server Component）。`@/features/persons` から `Persons` を呼ぶ
- `features/persons/index.ts` : feature の公開口。`"use client"` の境界にし、ページ本体は Server Component のままにする
- `features/persons/components/Persons.tsx` : データ取得を持つラッパー
- `features/persons/components/PersonsStatus.tsx` : loading と error の表示
- `features/persons/components/PersonsView.tsx` : 表示専用。Storybook で使う
- `features/persons/hooks/usePersons.ts` : データ取得
- `features/persons/api/person-api.ts` : API 呼び出し
- `features/persons/types/person.ts` : 生成型から `Person` と `CreatePersonDto` を再エクスポート
- `lib/api-client.ts` : 共通 axios クライアント
- `lib/openapi.d.ts` : OpenAPI から生成した型。直接編集しない

## API 型

```
backend DTO / Swagger
  → apps/backend/openapi.json
  → apps/frontend/src/lib/openapi.d.ts
  → axios
```

フロントの API 型は OpenAPI から生成します。feature の `types/` はその生成型を再エクスポートし、同じフィールドを手では書きません。backend の API を変えたら `npm run generate:api` で更新します。バックエンドのドメイン型は `persons/person.ts` に置きます。

Swagger は `@nestjs/swagger` でコードから生成します。`POST /persons` は `CreatePersonDto` を使い、`ValidationPipe` が不要な項目の除去と型変換をします。

## データベース

backend コンテナは、プロセスの起動前に `prisma migrate deploy` を実行します。適用済みの migration は再実行しません。新しい migration を作るときは `prisma migrate dev` を使います。

`prisma/seed.ts` はローカル確認用です。`Person` を削除してから、織田信長、豊臣秀吉、徳川家康を入れます。起動時には実行しません。起動中の API が使わない seed の読み取りは、`src` に置かず `apps/backend/prisma/` に置きます。

```bash
docker compose exec backend npx prisma db seed
```
