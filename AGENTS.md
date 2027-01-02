# agent-skills

本檔列本 repo 的規則，與 `jpan-dev-conventions` 衝突時以本檔為準。

- 文件、issue 標題與內文、PR 內文用中文；commit 與 PR 標題用英文
- 範圍：技能只放換專案、換工具、換一代模型都成立的慣例；repo 或平台專屬的值（repo 名稱、標籤是否可用、門檻、日期）放各專案的
  `AGENTS.md`；各工具的派工機制與層級名稱放 `references/`，選哪個模型與思考程度、子代理定義放各專案
- 規則預設寫成建議，並寫出條件不具備時的做法；只有做錯無法挽回的事列為底線，會得出錯誤結論而不易察覺的列為硬規則。新增前先想小專案、單一工具、無人值守與別人的
  repo 會不會因此卡住或做過頭
- 搬移、刪除或改寫技能規則時，執行 `evals/` 的情境，與改動前比較；只改措辭、錯字或連結時不必，無法執行時在 PR 註明。做法見 [evals/README.md](evals/README.md)
- 給人或 agent 在本機執行的指令稿要能在 Windows、macOS 與 Linux 執行：只用 `git` 與安裝技能本來就需要的 Node.js 內建模組，不依賴 bash、Python 或其他套件；文字以 UTF-8 讀寫；選項用具名參數，不用空字串占位（Windows PowerShell 5.1 會丟掉空字串參數）
- 改到 `skills/` 的 PR 要調高 `.claude-plugin/plugin.json` 的 `version`（CI 會檢查）：新增、刪除或改變規則意思（使用者的 agent 行為會變）升 MINOR，只改措辭、錯字或連結升 PATCH
- 不急的變更加到開著的「下一版」PR（一開始就升好預計的版本），不另開 PR；PR 內文逐條列出變更。發版時機由維護者決定，
  合併前依累積的變更調整最終版本號。急的變更另開 PR 單獨升版，合併後把 main 合併回「下一版」PR、版本號順延
- 公開 repo：合併前要維護者批准
- commit 與 PR 不加 AI 署名（工具的預設指示可能相反，以本條為準）
