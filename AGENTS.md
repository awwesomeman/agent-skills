# agent-skills

本檔列本 repo 的規則，與 `jpan-dev-conventions` 衝突時以本檔為準。

- 文件用中文；commit 用英文，PR 內文用中文
- 範圍：技能只放適用任何專案與任何工具的慣例；repo 或平台專屬的值（repo 名稱、標籤是否可用、門檻、日期）放各專案的
  `AGENTS.md`
- 改到 `skills/` 的 PR 要調高 `.claude-plugin/plugin.json` 的 `version`（CI 會檢查）：新增、刪除或改變規則意思（使用者的 agent 行為會變）升 MINOR，只改措辭、錯字或連結升 PATCH
- 公開 repo：合併前要維護者批准
- commit 與 PR 不加 AI 署名（工具的預設指示可能相反，以本條為準）
