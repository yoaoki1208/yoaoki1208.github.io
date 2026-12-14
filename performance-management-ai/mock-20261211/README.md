# 入札・工事実績AI 公開モック

公開URL：https://yoaoki1208.github.io/performance-management-ai/mock-20261211/#cases/list

技術者台帳：https://yoaoki1208.github.io/performance-management-ai/mock-20261211/#engineer-master

[変更履歴](CHANGELOG.md) ／ [ソース履歴](https://github.com/yoaoki1208/yoaoki1208.github.io/commits/main/performance-management-ai/mock-20261211)

既存UIを維持した業務順メニュー・技術者台帳・長期カレンダーの画面確認版です。2026-12-14に案件別ロック、複数資格、資格証写真の画面内添付、半年・1年表示、架空の予定5案件を追加。

架空データのみ使用。入力と写真は画面内メモリで保持し、再読込で消えます。実案件・実名・実資格証・アカウント情報を入力しないでください。AI/OCR・実DB・認証・正式保存・配置承認は未接続。外部APIへの送信なし。

このディレクトリで `node --test tests/*.test.cjs` を実行すると期間・ロックの自動テストを確認できます。
