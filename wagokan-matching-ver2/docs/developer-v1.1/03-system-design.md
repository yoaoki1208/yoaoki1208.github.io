# 和合館 会員案件マッチング 設計仕様書

版：v1.1／2026-12-17
対応：[要件定義](01-requirements.md)／[アーキテクチャ](02-architecture.md)
API・DB名、入力上限・再試行等は実装用の設計基準案。製品との適合確認後に確定する。本書はソース・マイグレーションの実装成果ではない。

## 1. モジュールと画面

`auth`（認証アダプター）、`membership`（所属・企業・招待）、`projects`、`applications`、`notifications`、`audit`を同一アプリ内で分離する。会員画面と事務局画面は共通のフォーム・表・検証・エラー部品を使用する。

| UI | 読込・更新 | 制限 |
| --- | --- | --- |
| 案件一覧／詳細 | 公開案件、企業名・本社住所・紹介 | メール・電話・他社応募件数を返さない |
| 案件登録／編集 | 同じフォーム・検証 | 自社のみ。更新時にversion必須 |
| 自社応募／自社募集の応募者 | 共通一覧・詳細 | APIで当事者判定。行動ボタンだけ立場で切替 |
| 会社登録／訂正 | 共通項目定義 | 本社住所と1つのメール。会員側に自己編集APIを設けない |
| 担当交代 | 氏名・共用メール・理由 | 企業情報はそのまま、旧担当者を停止 |
| 事務局案件管理 | 公開内容＋掲載状態 | 応募本文・採否更新を含めない |

初期画面はログイン。読込中・空状態・入力エラー・通信失敗・競合・利用停止を分けて表示する。API成功前に保存・送信成功を表示しない。ボタンの連打抑止は補助でありDB側の重複制約を必須とする。

## 2. データモデル

全主キーはUUID、時刻はUTCのtimestamptz、日付はdate。表示と期限判定はAsia/Tokyo。物理削除は通常管理画面で提供せず、保持・削除方針決定後に運用手順を用意する。

```mermaid
erDiagram
 COMPANIES ||--o{ USERS : belongs
 COMPANIES ||--o{ PROJECTS : owns
 PROJECTS ||--o{ APPLICATIONS : receives
 COMPANIES ||--o{ APPLICATIONS : applies
 USERS ||--o{ PROJECTS : created_by
 USERS ||--o{ APPLICATIONS : submitted_by
 USERS ||--o{ ACCOUNT_OPERATIONS : requests
 USERS ||--o{ AUDIT_LOGS : acts
```

| テーブル | 主要カラム | 制約・補足 |
| --- | --- | --- |
| companies | id, name, prefecture_code, address_line, building, phone, introduction, status, version, created_at, updated_at | 企業名・都道府県・番地必須。status=active/stopped。連絡メールを複製しない |
| users | id, auth_subject, company_id, role, name, email, email_verified_at, status, version, created_at, updated_at | role=member/admin。memberはcompany必須、adminはcompanyなし。status=invited/active/stopped。auth_subject一意・未作成時null |
| account_operations | id, user_id, kind, target_email, state, provider_request_id, attempts, last_error_code, next_attempt_at, created_at | 招待・メール変更の実行状態。秘密トークン・パスワードを保存しない |
| projects | id, company_id, created_by, title, type, prefecture_code, city, trade, start_date, end_date, deadline_date, capacity, description, conditions, status, visibility, version, created_at, updated_at | status=open/closed、visibility=published/suspended。所有企業は更新不可 |
| applications | id, project_id, applicant_company_id, submitted_by, capacity, available_date, proposal, contact_consent_at, status, project_snapshot, submitted_name_snapshot, version, created_at, updated_at | UNIQUE(project_id,applicant_company_id)。status=applied/discussing/accepted/rejected/withdrawn |
| request_keys | actor_id, operation, key, request_hash, resource_id, response_code, expires_at | UNIQUE(actor_id,operation,key)。業務保存と同じTXで登録。保持24時間案 |
| audit_logs | id, actor_user_id, actor_company_id, actor_name_snapshot, action, target_type, target_id, before_state, after_state, reason, request_id, created_at | 業務変更と同じTX。秘密情報・提案全文・パスワードを記録しない |

usersの会社所属は不変。担当交代では別userを作成し、既存userを書き換えて過去の実行者を失わない。1社のinvited/activeのmemberは部分一意制約で1名に制限する。メールはアプリ内の一貫した正規化キーで招待中・有効利用者間を一意とする。認証サービスのメール正規化と一致させ、メール本文のドット・プラス部分を独自に削除しない。

電話・企業紹介・建物名は空文字をnullへ正規化。DBのNOT NULLだけに頼らず、必須文字列はtrim後の非空を検査。メールの現在値はusers.emailのみ。pendingの新メールはaccount_operations.target_emailに保持し、確認前の連絡先として使用しない。

主なインデックス：projects(company_id,created_at,id)、projects(status,visibility,prefecture_code,trade,created_at,id)、applications(applicant_company_id,created_at,id)、applications(project_id,created_at,id)、audit_logs(target_type,target_id,created_at)。キーワードは初期件数ではパラメータ化部分一致を基本とし、計測後に索引を検討する。

project_snapshotは応募時点の案件名、募集企業名、募集種別、地域、工種、作業期間、応募期限、体制、本文、条件、案件versionを含む。連絡メール・電話は複製せず、常に有効な現在担当者から解決する。

## 3. 入力・表示の検証

| 項目 | 設計上限・検証案 |
| --- | --- |
| 企業名／担当者名 | 企業名200文字、担当者100文字、trim後必須 |
| 本社住所 | 都道府県コード01〜47、住所200文字必須、建物名200文字任意 |
| 共用メール | 必須・形式検証・上限254文字・認証サービス本人確認。正規化重複を拒否 |
| 電話／企業紹介 | 電話30文字任意（数字、空白、+、括弧、ハイフン）、紹介1000文字任意 |
| 案件 | タイトル200、city100、capacity200、本文5000、条件5000文字。定義済み列挙値以外を拒否 |
| 案件日付 | 開始日≦終了日、応募期限は公開時点のJST当日以降かつ作業終了日以前 |
| 応募 | 体制200・提案5000文字必須、開始可能日≦案件終了日、同意必須 |
| 管理理由 | 停止・復旧・交代で1〜500文字必須 |
| 検索・一覧 | キーワード100文字、page_size既定20・最大100、固定の並び順created_at DESC,id DESC |

日付が不正な文字列、存在しないID、未定義フィールドによるrole/companyの変更を拒否する。入力文字数はクライアントとサーバーで同じ規約を使う。テキストはHTMLとして解釈せずエスケープ表示する。

既存の期限切れ案件を編集する場合、新たに応募可能な期限を設定しない限り受付不可。終了済み案件はstatusを戻せない。案件開始後の募集も終了日まで許容するため、deadline≦startを強制しない。

## 4. API契約

APIは `/api/v1` 配下、JSON。書込はCSRF対策付きセッション認証。初期設定・再設定の実URLとコールバックは選定認証サービスの標準機能に合わせる。戻り先は許可済み同一オリジンに限定する。

| API | 操作権限 | 処理 |
| --- | --- | --- |
| GET /me | 認証済み | 現在の有効所属・役割を取得。招待中は状態のみ |
| GET /projects | 有効member | 公開・有効企業の案件検索。通常は受付可能案件、期限切れ表示は明示フィルターがある場合のみ |
| GET /projects/:id | 有効member | 公開案件詳細。自社は非公開状態も閲覧可。連絡先を含めない |
| POST /projects | 有効member | 自社案件を登録。企業と実行者はセッションから取得 |
| PATCH /projects/:id | 所有member | 共通フォームの更新。expected_version必須 |
| POST /projects/:id/close | 所有member | 募集終了。expected_version必須 |
| GET /my/projects | 有効member | 自社の全状態案件と応募数 |
| POST /projects/:id/applications | 有効member・他社 | 応募＋履歴保存。Idempotency-Key必須 |
| GET /my/applications | 有効member | 自社応募一覧 |
| GET /projects/:id/applications | 所有member | 自社募集への応募一覧 |
| GET /applications/:id | 有効な当事者 | 提案・スナップショット・有効相手の現在連絡先 |
| POST /applications/:id/status | 募集側member | discussing/accepted/rejectedへの遷移。expected_version必須 |
| POST /applications/:id/withdraw | 応募側member | withdrawnへ。expected_version必須 |
| GET /admin/companies, GET /admin/companies/:id | admin | 台帳と現担当者、招待・変更待ち状態 |
| POST /admin/companies | admin | 企業・招待中担当者と招待実行を登録 |
| PATCH /admin/companies/:id | admin | 共通フォームで会社・担当者訂正。メール変更は確認フローへ |
| POST /admin/companies/:id/stop | admin | 理由付き利用停止。version必須 |
| POST /admin/companies/:id/transfer | admin | 旧担当者停止＋新担当者招待。理由・version必須 |
| POST /admin/users/:id/reinvite | admin | 未完了の招待を再案内。回数制限・履歴必須 |
| GET /admin/projects, GET /admin/projects/:id | admin | 掲載管理用の公開内容。応募本文なし |
| POST /admin/projects/:id/visibility | admin | suspended/publishedを明示。理由・version必須 |
| GET /admin/audit-logs | admin | 管理操作の必要な範囲の履歴 |

企業再開は通常の画面機能に含めず、本人確認・初期設定再案内を伴う運用手順とする。応募の終端訂正も通常APIで戻さず、事務局承認を得た保守作業と履歴で扱う。

レスポンス：作成201、読込・更新200、初期設定案内受付202等。未認証401、権限・停止403、対象非公開404、状態・version・重複409、入力422、回数超過429、基盤障害503。第三者の応募IDは存在しても404。エラー形式は `{code,message,field_errors?,request_id}`。内部SQLや認証サービスの秘密情報を返さない。

## 5. 認可・投影

会員APIはセッション→users.status=active→companies.status=active→操作対象の所有／当事者を確認。adminの判定を「ログイン済み」で代用しない。業務DBをリクエストごとに照会し停止を反映する。

- 公開案件レスポンス：会社名・本社住所・紹介のみ。共用メールと電話を含めない。
- 応募一覧：当事者の必要最小項目。第三者の応募件数や提案も返さない。
- 応募詳細：申請者または募集所有企業の有効ユーザーに限り返す。相手が停止・招待中・担当者不在なら連絡先nullと状態案内を返す。
- 管理台帳：登録・訂正に必要な個人情報を表示。応募本文をJOINして返さない。
- 非公開APIに `Cache-Control: no-store`。ログへAuthorization、Cookie、設定リンク、入力パスワードを残さない。

## 6. 原子的処理・状態遷移

応募処理の順序：現在利用者と関係企業を再確認→案件行をロック→open/published・相手active・JST期限内・自社以外を確認→request_keys確認→応募とsnapshot作成→履歴→COMMIT。同じキー・同じ内容は同じ結果、同じキー・違う内容は409。別キーの再送でも案件・法人の一意制約で応募を重複させない。

募集終了・掲載停止は同じ案件行をロックして応募と直列化する。企業停止と応募は企業状態行の共有／排他ロック等で競合を直列化し、利用者停止も書込確定直前に再確認する。ロック順序は企業ID昇順→利用者ID昇順→案件→応募の順に統一し、デッドロック時は安全に再試行する。

採否／辞退は `id AND status IN ('applied','discussing') AND version=expected` の条件付きUPDATE。更新件数0なら409、成功時version加算と履歴を同じTXに保存。終端からの変更を受け付けない。募集終了だけで応募行を更新しない。

```mermaid
stateDiagram-v2
 [*] --> applied: 応募
 applied --> discussing: 募集側
 applied --> accepted: 募集側
 applied --> rejected: 募集側
 applied --> withdrawn: 応募側
 discussing --> accepted: 募集側
 discussing --> rejected: 募集側
 discussing --> withdrawn: 応募側
 accepted --> [*]
 rejected --> [*]
 withdrawn --> [*]
```

## 7. 招待・メール変更・交代

会社登録は企業と招待中userを先に作成し、account_operationsを永続化。認証サービスのユーザーIDはアダプターで照合して設定。失敗は管理画面で案内未完了と示し、再案内で回復する。招待・コールバックの再送を冪等に処理する。

共用メールの変更は現在メールでの認証と新メール確認を標準機能で実施する。確認待ちは旧メールを現在値として保持。サーバーが認証サービスの確認済み新メールを照合した時だけusers.email更新・履歴保存し、以後の認証メール・業務連絡先を切替。ブラウザの申告だけでメール値を変更しない。旧セッション失効方法と通知先の変更は製品選定時に検証する。

交代は1トランザクションで旧userをstopped、新userをinvitedとして保存し、招待実行を登録。過去のproject.created_by/application.submitted_byは旧userを維持。既存応募は会社IDで見えるため、設定後の新担当者が引き継ぐ。事務局の共用メール訂正と、別人への交代を同じ更新で処理しない。

## 8. 認証メールと通知範囲

初期設定・パスワード再設定のみ送信する。案内リンクの作成・有効期限・使用済み管理・送信は標準認証サービスへ委ねる。自己登録は禁止し、初期設定は事務局が登録した本人を対象とする。再設定の受付応答は登録有無を明かさず、正規の戻り先のみ許可する。

招待送信失敗はaccount_operationsで処理結果を記録し、事務局の再案内操作で再実行する。確認待ちを有効状態と混同しない。パスワード再設定の再依頼・送信制限・エラー取得は認証サービス標準機能で実現し、独自の応募通知キューは作らない。

新規応募、募集公開、採否、辞退、会社情報訂正で自動通知メールは送らない。応募処理はメール基盤に依存せずDB保存で完了する。募集側は自社募集の一覧・詳細を開いて応募を確認する。notification_jobsテーブル、応募通知用環境変数・ジョブ・メール本文テンプレート・監視・再送処理は実装しない。

共用メール変更の本人確認は、アカウントの安全な変更に必要な認証手続きとして扱う。独立した業務通知機能は追加しない。選定サービスで旧・新メールへの確認案内が必要な場合は認証手続きの送信として適用し、業務通知が増えるものではないことを導入時に確認する。

## 9. セキュリティ・運用

認証セッションは標準基盤を利用し、Secure/HttpOnly/SameSiteのCookie方針を選定製品に合わせる。書込のOrigin/CSRF検査、認証・再設定・招待の回数制限、許可済みリダイレクト、HTMLエスケープ、パラメータ化SQLを実施。パスワード長・期限・試行制限は認証サービスのポリシーを設定し要件に適合確認する。

ログはrequest_idで画面・API・認証管理操作を対応付ける。入力本文・メールを汎用アクセスログへ出さず、管理者限定の必要な監査情報だけ保持する。ログの保持日数・個人情報削除期限は運用合意前に固定しない。

バックアップ復元は隔離環境で実施し、認証メール実送信無効→DB復元→認証ID照合→所属・案件・応募・履歴検査→アカウント処理状態照合→再案内の要否確認→運用復帰の順とする。認証サービスの復元機能がDBと同じでない場合は本人再招待手順を用意する。

## 10. 試験と移行

| 試験 | 対応要件 | 確認 |
| --- | --- | --- |
| 認証・停止 | F01/F02、T01/T02/T09 | 招待期限、再利用不可、停止済みセッション、担当交代 |
| 分離・認可 | F03〜F08、T03/T04 | 3社＋adminでAPI直叩き・ID差替・レスポンス項目確認 |
| 業務境界 | F04〜F06、T05/T07 | JST日付境界、終了・非公開、既存応募の継続 |
| 競合・再送 | F05/F06、T06 | 二重応募、同一キー本文違い、採否と辞退、終了と応募 |
| メール障害 | F09、T08 | 初期設定・再設定の成功、送信失敗、再依頼、期限切れ。応募・採否時の自動メール送信がないこと |
| フォーム | F02、T10/T11 | 必須のみ・任意空欄・47都道府県・住所保存・メール変更整合 |
| 端末・表示 | S01〜A03、T12 | PC／スマホ、入力エラー、長文、空状態、401/403/409/503 |
| 復元 | F10、T13 | バックアップから関係・認証対応・アカウント処理状態を再確認 |

モックのサンプル配列・任意ログイン・メモリ保存は本番へ移行しない。本番初期登録は事務局確認済みの会社情報のみ。大量移行・CSV専用画面は対象外。検証データと本番データを混在させない。

## 11. 実装前の確認点

サービス契約前に招待・メール変更・MFA・失効の標準機能、DBの制約とロック、バックアップ復元を少量の検証データで確認する。計画工数を超える場合は範囲・構成・納期を協議し、予備工数だけで吸収すると約束しない。

## 12. v1.1変更と実装禁止事項

v1.0にあった新規応募通知と通知ジョブ設計を削除。旧版からコード化する際にnotification_jobsや定期配信を復活させない。認証・所属・重複応募制約・監査・バックアップは削減しない。顧客向け資料の通知範囲変更を優先する。
