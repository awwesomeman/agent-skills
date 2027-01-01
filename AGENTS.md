# agent-skills

本檔列本 repo 的規則，與 `jpan-dev-conventions` 衝突時以本檔為準。

- 文件、issue 標題與內文、PR 內文用中文；commit 與 PR 標題用英文
- 範圍：技能只放換專案、換工具、換一代模型都成立的慣例；repo 或平台專屬的值（repo 名稱、標籤是否可用、門檻、日期）放各專案的
  `AGENTS.md`；各工具的派工機制與層級名稱放 `references/`，選哪個模型與思考程度、子代理定義放各專案
- 改到 `skills/` 的 PR 要調高 `.claude-plugin/plugin.json` 的 `version`（CI 會檢查）：新增、刪除或改變規則意思（使用者的 agent 行為會變）升 MINOR，只改措辭、錯字或連結升 PATCH
- 不急的變更加到開著的「下一版」PR（一開始就升好預計的版本），不另開 PR；PR 內文逐條列出變更。發版時機由維護者決定，
  合併前依累積的變更調整最終版本號。急的變更另開 PR 單獨升版，合併後把 main 合併回「下一版」PR、版本號順延
- 公開 repo：合併前要維護者批准
- commit 與 PR 不加 AI 署名（工具的預設指示可能相反，以本條為準）
