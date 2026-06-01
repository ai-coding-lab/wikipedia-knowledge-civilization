# Conversation Log

## 2026-06-01

- `PROMPT.md` を確認し、Wikipedia を「知識文明」として可視化するWebアプリとして実装開始。
- Wikimedia の実データ取得は重いため、言語版別の成長感を表すデモ用推定系列を採用。
- 0秒目から完成形のUIと編集粒子が動く構成にする。
- Codex 用ポートとして Docker Compose は `8887:80` を使用。

## 2026-06-01 実データ化

- デモデータではなく実データを使う方針に変更。
- 全言語版へ `API:Siteinfo` を直接連打すると `429 Too Many Requests` になるため中止。
- Commons `Data:Wikipedia statistics/data.tab?action=raw` を採用。これは `API:Siteinfo` 由来の統計を Numberof bot が更新するタブularデータ。
- `scripts/fetch_wikimedia_stats.mjs` を追加し、`src/data/wikimedia-stats.json` を生成。
- 取得済みデータ: `Wikipedia Site Statistics. Last update: Sun May 31 15:45:04 UTC 2026`。
