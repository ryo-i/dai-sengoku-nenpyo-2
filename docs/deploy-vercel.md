# Vercel と Neon に出す

大戦国・年表を、フロントとバックは Vercel の 1 プロジェクト、データベースは Neon の 1 プロジェクトとして公開する手順です。置き場所の判断は [deploy.md](deploy.md) にあります。

リポジトリには、すでに次が入っています。

- ルートの `vercel.json` が `apps/frontend` と `apps/backend` を 1 つのプロジェクトにし、`/persons` と Swagger の `/api`、`/api-json` をバックエンドへ送ります。
- `apps/backend/scripts/vercel-prisma.js` が、Vercel 上のインストールで Prisma Client を生成し、クエリコンパイラの WASM を Function に入る形へ置き換え、接続文字列があれば `prisma migrate deploy` を実行します。

画面と API は同じホストになるので、ブラウザから見る URL は 1 つです。

## Vercel にプロジェクトを作る

1. Vercel に GitHub アカウントでログインし、対象リポジトリを Import します。
2. **Root Directory はリポジトリのルートのまま**にします。`apps/frontend` にすると `vercel.json` が読まれず、フロントだけになります。Framework Preset や Build Command は上書きしません。
3. 環境変数 `NEXT_PUBLIC_API_URL` を `/` にします。Production と Preview の両方です。この値はビルド時に埋め込まれるので、変えたあとは再デプロイが必要です。
4. Deploy します。この時点ではデータベースがまだ無いので、画面は出ても `/persons` は失敗します。

GitHub 上では、このコミットの Vercel が緑の ✓ になってから公開 URL を開きます。● のあいだは、前のデプロイが公開されたままです。

同じコミットで GitHub Actions の `CI / test` も動きます。これは lint、ビルド、テストで、Vercel への公開や Neon への反映は行いません。テストが失敗しても、Vercel のデプロイは続きます。テストの失敗で本番の URL を止める設定と、作業ブランチをマージ前に別 URL へ出す仕組みは [deploy.md の CI とデプロイ](deploy.md#ci-とデプロイ) にあります。

`プロジェクト名.vercel.app` がすでに使われているときは、`プロジェクト名-beta.vercel.app` のように接尾辞が付きます。アプリがベータ版という意味ではありません。

## Neon を接続する

Neon 用の設定ファイルはありません。Vercel の Marketplace（または Storage）から、このプロジェクトに Neon を接続します。

1. Region は、Vercel の Function と同じにします。既定の Function は米国東部（Washington, D.C.）です。
2. Auth と Realtime はオフにします。このアプリの API は NestJS です。
3. プランは Free にします。
4. 接続先の Vercel プロジェクトは、いま作ったプロジェクトにします。
5. Environments は **Production** と **Preview** にします。
6. **Create database branch for deployment** は **Preview だけ**オンにします。Production はオフです。Production をオンにすると、本番デプロイのたびに接続先のデータベースが変わります。
7. Custom Prefix は空にします。文字が入っていると、環境変数名が `DATABASE_URL` ではなくなります。サンプルとして `STORAGE` と表示されていても、入力されていなければそのままで構いません。
8. Sensitive はオンのままにします。オンにすると、あとから Vercel の画面では値を表示できません。接続文字列や、あとから足す署名鍵の置き方は [deploy.md の秘密と公開範囲](deploy.md#秘密と公開範囲) にあります。
9. Connect します。Skip は押しません。

接続できると、Vercel の **Settings → Environment Variables** に次が入ります。どちらも Production と Preview に付いていることを確認します。ほかの変数が増えていても、アプリが使うのはこの 2 つです。

| 名前 | 用途 |
| --- | --- |
| `DATABASE_URL` | アプリが使うプール接続 |
| `DATABASE_URL_UNPOOLED` | migration が使う直接接続 |

本番の `/persons` が 500 になり、Runtime Logs に `Can't reach database server at 127.0.0.1:5432` と出るときは、`DATABASE_URL` が本番に反映されているかを先に確認します。変数が Preview にしか付いていなければ、**Storage → 対象の Neon DB → Projects → プロジェクト行の ⋮ → Update Project Connection** で **Environments** に Production を追加します。**Create Database Branch For Deployment** は Preview だけオンのままです。保存後、両方の変数に Production が付いたことを確認し、次の手順で再デプロイします。

## 環境変数を反映して再デプロイする

変数を足しただけでは、公開中のデプロイは変わりません。

1. プロジェクトの **Deployments** を開きます。
2. 最新のデプロイの **⋯** から **Redeploy** を選びます。
3. Environment は Production、対象はいまの `main` にします。
4. **Use existing Build Cache** はオフにします。インストールからやり直すので、新しい接続文字列で migration が走ります。

緑の ✓ のあと、公開 URL の `/persons` を開きます。成功するとステータスは 200 で、中身は `[]` です。画面は「人物一覧」の **0 名** です。サンプルの 3 人は、この時点では入っていません。

Logs に `The SSL modes ... are treated as aliases for 'verify-full'` と出ることがあります。これは今後の `pg` の仕様変更を知らせる警告で、接続失敗ではありません。

## サンプルデータを 1 回だけ入れる

`prisma/seed.ts` は、`Person` をすべて削除してから、織田信長、豊臣秀吉、徳川家康を入れます。起動時やデプロイ時には走りません。本番が空のうちに、手元の端末から 1 回だけ実行します。

Vercel の Sensitive な環境変数は、あとから値を表示できません。接続文字列は Neon の管理画面からコピーします。Vercel の Storage からそのプロジェクトを開けます。

1. Vercel の Storage で対象の DB を開き、**Open in Neon** を押します。Neon の左上にある **Connect** を開き、本番ブランチを選びます。
2. **Connection pooling** をオフにします。短い方が直接接続で、`DATABASE_URL_UNPOOLED` と同じです。オンにするとホスト名に `-pooler` が入り、アプリ用の `DATABASE_URL` になります。
3. 表示が折り返されていても、`postgresql://` から末尾までが 1 本の文字列です。
4. Node 22 で、`npm ci` 済みのリポジトリのルートから下のコマンドを、最後の `)` までまとめてターミナルに貼り付けて実行します。リポジトリの Prisma 6 を直接使い、seed が起動する `ts-node` も同じ `node_modules/.bin` から探します。

   ```bash
   (
     cd apps/backend || exit 1
     printf 'Neon の直接接続 URL: '
     IFS= read -rs NEON_DATABASE_URL
     printf '\n'
     [ -n "$NEON_DATABASE_URL" ] || exit 1
     PATH="$PWD/../../node_modules/.bin:$PATH" \
       DATABASE_URL="$NEON_DATABASE_URL" ../../node_modules/.bin/prisma db seed
   )
   ```

5. コマンドを実行すると、ターミナルは `Neon の直接接続 URL:` と表示して入力を待ちます。**ここで初めて**、Neon からコピーした `postgresql://` で始まる URL だけを貼り付けて Enter を押します。引用符や `psql` コマンドは不要です。貼り付けても画面には何も表示されず、URL はシェルの履歴にも残りません。
6. `The seed command has been executed.` と出れば完了です。公開 URL を開き直し、トップページに 3 名が表示されることを確認します。

途中で `package.json#prisma` の非推奨警告や `pg` の SSL モードの警告が出ても、上の完了メッセージが出て 3 名が表示されれば seed は成功です。Prisma や `pg` のメジャーバージョンを上げるときに、seed の設定方法と SSL モードを見直します。

画面や API で人を追加したあとに、このコマンドを再実行すると、その人も消えます。

## ローカルに残すもの

Storybook（`npm run storybook`、`http://localhost:6006`）と Prisma Studio（`npm run studio`、`http://localhost:5555`）は、この公開 URL には出しません。開発中に手元で見る画面です。Neon の表や SQL は、Neon の管理画面で見ます。
