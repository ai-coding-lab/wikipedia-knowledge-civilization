# Wikipedia Knowledge Civilization - Architecture

## ディレクトリ構成

```text
wikipedia-knowledge-civilization/
├── PROMPT.md
├── README.md
├── CONVERSATION.md
├── Dockerfile
├── docker-compose.yml
├── nginx.conf
├── .gitignore
├── scripts/
│   └── fetch_wikimedia_stats.mjs
├── doc/
│   └── architecture.md
└── src/
    ├── data/
    │   └── wikimedia-stats.json
    ├── index.html
    ├── summary.html
    └── narration-script.json
```

## 使用ライブラリ一覧

| ライブラリ | バージョン | 用途 |
|---|---:|---|
| Node.js | 18+ | Wikimedia 実統計の取得 |
| Vanilla JavaScript | ES2020 | アニメーション制御、実データJSON読み込み |
| Canvas 2D | Browser API | 言語大陸、記事セル、編集粒子の描画 |
| CSS3 | Browser API | HUD、テロップ、イントロ、CTA の演出 |
| nginx | alpine | 静的ファイル配信 |

外部JavaScriptライブラリは使っていません。取得スクリプトも Node.js 標準の `fetch` と `fs` のみを使います。

## データについて

このバージョンは Wikimedia の実データを `src/data/wikimedia-stats.json` にキャッシュして表示します。

主データ:

- `https://commons.wikimedia.org/wiki/Data:Wikipedia_statistics/data.tab?action=raw`
- Commons の `Data:Wikipedia statistics/data.tab`
- データ説明: `Calculated from mw:API:Siteinfo and posted by Numberof bot`
- 取得済み更新時刻: `Wikipedia Site Statistics. Last update: Sun May 31 15:45:04 UTC 2026`

補助データ:

- MediaWiki RecentChanges API から主要6言語版の直近記事変更を取得します。
- 編集者名・IPアドレスは取得しません。ページタイトル、時刻、変更種別のみを保存します。

注意:

- `activeUsers` は言語版ごとの active users の合算であり、同一人物が複数言語版で活動した場合は重複し得ます。
- タイムライン演出は現在の実統計値をスケールして成長感を出しています。現在HUDとカードは取得した実データです。

## コンテナレベルのデータフロー

```mermaid
graph LR
    Browser[Browser] -->|HTTP :8887| Nginx[nginx container]
    Nginx --> Static[/usr/share/nginx/html/]
    Fetcher[Node fetch script] -->|Writes JSON| Static
    Wikimedia[Wikimedia / Commons data.tab] --> Fetcher
    Static --> Index[index.html]
    Static --> Data[wikimedia-stats.json]
    Static --> Summary[summary.html]
    Static --> Narration[narration-script.json]
    Data --> Index
    Index --> Browser
```

## モジュールレベルのデータフロー

```mermaid
graph TB
    RealData[wikimedia-stats.json] --> Loader[Data loader]
    Loader --> State[Simulation state]
    LanguageContinents[Language continent model] --> State
    State --> HUD[HUD counters]
    State --> Canvas[Canvas renderer]
    State --> Overlay[Hook / Intro / CTA overlays]
    Canvas --> Continents[Glowing language continents]
    Canvas --> Cells[Article cells]
    Canvas --> Particles[Edit particles]
    Canvas --> Pulses[Repair pulses]
```

## 設計判断

1. 0秒目から完成形を表示するため、初期状態で全大陸と粒子を描画する。
2. スクロールなしの 9:16 ショート画角を固定し、重要テキストを左寄りの安全域に配置する。
3. 記事名や編集者個人は表示せず、集計指標と抽象表現だけで見せる。
4. 数値は実データの取得元と更新時刻を画面内とドキュメントに明記する。
