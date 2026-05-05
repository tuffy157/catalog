# tuffy157 catalog

購入機能なしの、EC風ファッションカタログサイトです。

- ヘッダー名：tuffy157
- 商品一覧
- 検索
- ブランド別表示
- カテゴリー別表示
- 参考上代表示
- ブラウザ内お気に入り
- Supabase 連携時は管理画面から商品登録・画像アップロード

## 構成

```text
tuffy157-catalog/
├── index.html
├── admin.html
├── README.md
├── assets/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── config.js
│   │   ├── supabase.js
│   │   ├── products.js
│   │   ├── app.js
│   │   └── admin.js
│   └── images/
│       └── .gitkeep
└── supabase/
    └── schema.sql
