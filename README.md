# Wikipedia Knowledge Civilization

Wikipedia の言語版、記事数、編集履歴を「人類の知識文明」として可視化する YouTube Shorts 向けWebアプリです。

## 起動

```bash
docker compose up --build
```

Open http://localhost:8887

## 内容

- 9:16 縦長レイアウト
- 0秒目から完成した知識文明を表示
- 言語版を大陸、記事を光セル、編集を流れる粒子として表現
- HUDで年、言語版数、記事数、編集数、貢献者数を常時表示
- データは `scripts/fetch_wikimedia_stats.mjs` で取得した Wikimedia 実統計を使用

## データ更新

```bash
node scripts/fetch_wikimedia_stats.mjs
```

生成先: `src/data/wikimedia-stats.json`

主データは Commons の `Data:Wikipedia statistics/data.tab` です。これは MediaWiki `API:Siteinfo` 由来の統計を bot が更新しているタブularデータです。
