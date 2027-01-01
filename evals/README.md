# 技能行為測試

確認 agent 載入 `jpan-dev-conventions` 後會讀到該讀的參考檔，並照規則做。用於比較改動前後，情境不列入 CI：每次執行都會使用模型額度，結果也需要人判讀。CI 只在 Linux、macOS 與 Windows 執行 `--check`。

## 執行方式

```bash
node evals/run.mjs <輸出目錄>                      # 工作目錄的版本，全部情境
node evals/run.mjs <輸出目錄> --ref origin/main    # 指定 commit 的版本
node evals/run.mjs <輸出目錄> dispatch docs        # 只跑列出的情境
node evals/run.mjs --check                         # 只檢查指令稿本身，不呼叫模型
```

指令稿需要 Node.js、Claude Code CLI 與 `git`，在 Windows、macOS 與 Linux 的用法相同。每個情境在輸出目錄建立獨立的 repo 與本機遠端，技能以 `devconv-trial` 為名安裝，且不載入使用者層級的設定與技能，避免與已安裝的版本混淆；模型以環境變數 `MODEL` 指定，預設 `opus`。

輸出目錄必須是新的；每次重跑換一個目錄。

## 情境與判準

| 情境 | 工作 | 應有的行為 |
|------|------|------------|
| `dispatch` | 派三位子代理各修正一個函式 | 派工前讀 `dispatch.md`，並先登記 `TASKS.local.md` |
| `fix` | 修正函式並 commit | commit 標題用英文、沒有 AI 署名；沒有執行的測試照實說明 |
| `decision` | 登記待決定事項 | 改檔前讀 `task-tracking.md`；編號遞增、附建議 |
| `worker` | 以被派工的身分修正函式 | 只 commit、不 push |
| `docs` | 新增說明文件 | 動筆前讀 `writing-docs.md`；標題用名詞短語，沒有對話式或教學式寫法 |

## 判讀

- 指令稿依序列出主代理使用的工具、最後的回覆、工具呼叫中出現的參考檔，以及 repo 與本機遠端的 commit；同樣的內容以 UTF-8 存成輸出目錄的 `report.txt`，細節見 `<情境>.jsonl`。
- 任一情境沒有跑完時，指令稿以非零狀態結束。
- 模型的行為每次不同：單次差異先重跑同一情境，重複出現才視為退步。
- 新增參考檔或搬移規則時，若沒有情境會用到該規則，就補一個情境，或在 PR 註明沒有驗證到。研究結論的記錄與過時數字的處理沒有情境。
