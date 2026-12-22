# 派工工具

各工具怎麼派子代理或背景工作者、怎麼指定模型與思考程度。哪類工作用哪一級見 `SKILL.md` §5，各專案的實際對應寫在專案自己的文件；可用的模型與層級隨版本變動，下列只寫機制與層級名稱，現值以各節的查法為準。

## Claude Code

- 子代理定義在 `.claude/agents/*.md`；專案在檔頭以 `model`（別名如 `opus`、`sonnet`，或完整模型 id）與 `effort` 寫出各分級的預設（[Subagents](https://code.claude.com/docs/en/sub-agents)）
- 別名指向哪一版由 Claude Code 的版本與供應商決定（[Model configuration](https://code.claude.com/docs/en/model-config)）；新模型推出後，先 `claude update` 再開新 session，舊版的別名仍指向前一版。主線與子代理同系列時，子代理的別名會跟著主線的版本，要用不同版本就寫完整 id（[Subagents](https://code.claude.com/docs/en/sub-agents)）。實際用到的模型看 `claude -p "ok" --model <別名> --output-format json` 的 `modelUsage`
- 單次派工以 Agent 工具的 `model`（只收別名）與 `effort` 參數覆寫檔頭；環境變數 `CLAUDE_CODE_EFFORT_LEVEL` 優先於兩者（同上頁）
- 思考程度：`low`、`medium`、`high`、`xhigh`、`max`，可用的依模型而定
- 雲端 session 在 prompt 寫明模型與 effort

## OpenAI Codex CLI

- 非互動派工：`codex exec -C <工作目錄> -m <模型> -c model_reasoning_effort=<層級> -s <沙盒> -o <檔案> "<prompt>" < /dev/null`；`-o` 把最後一則訊息寫進檔案；stdin 沒關時會等額外輸入而不開始，背景執行一定要接 `< /dev/null`（[Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode)）
- `-c` 在 `codex --help` 標為 deprecated；不能用時，把設定寫進 `$CODEX_HOME/<名稱>.config.toml`，以 `-p <名稱>` 疊加
- 沙盒 `-s` 有 `read-only`（`codex exec` 的預設）、`workspace-write`（可寫工作目錄與暫存目錄，預設不開網路）、`danger-full-access`（停用沙盒）三種模式（[Agent approvals & security](https://learn.chatgpt.com/docs/agent-approvals-security)）
- `read-only` 與 `workspace-write` 限制寫入與網路，不限制讀取。Codex 仍可讀取 worktree 外的檔案。派工、憑證與禁用旗標見各 repo 的 `AGENTS.md`
- 思考程度：`model_reasoning_effort` 的值有 `low`、`medium`、`high`、`xhigh`（介面稱 Extra high）、`max`、`ultra`，可用的依模型與客戶端而定（[Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)）；`codex debug models` 列出本機版本各模型支援的層級與預設值，未指定時用模型的預設
- Persistent：官方文件只寫桌面 app 的 ∞ 按鈕，以及 API 中與固定思考程度互斥的 beta 設定（[Persistent reasoning](https://developers.openai.com/api/docs/guides/persistent-reasoning)）；CLI 的模型清單把 `persistent` 列為思考程度的一個值，用前以 `codex debug models` 確認，且會用掉多得多的額度

## Antigravity CLI（agy）

- 非互動派工：`agy -p "<prompt>" --model <模型 id> --mode <模式> --sandbox`；審查與第二意見用 `--mode plan`，實作用 `--mode accept-edits`
- 思考程度由模型 id 的結尾選（`-low`、`-medium`、`-high`、`-xhigh`），`agy models` 列出可用 id；`agy --help` 另列 `--effort`，與 id 結尾擇一使用
- 無人值守時，不在帳號 `settings.json` 允許清單的指令一律被拒；清單由使用者維護
- 不用 `--dangerously-skip-permissions`
