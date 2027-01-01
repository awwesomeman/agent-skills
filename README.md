# agent-skills

跨 Agent 使用的 AI Skills（Claude Code、Codex、Gemini CLI、Cursor、GitHub Copilot 等），只放工具預設不會做、不講就會出錯的慣例。

## 技能

| Skill | 何時載入 | 內容 |
|-------|----------|------|
| [jpan-dev-conventions](./skills/jpan-dev-conventions/SKILL.md) | commit、開 PR、審查合併、派子代理、寫文件、回報與引用、不可逆或公開的動作之前 | 底線與適用方式、不加 AI 署名、一個 PR 一個 commit、批准與安全、實作與審查、查證與來源、文件寫法、任務追蹤（附 `TASKS.local.md` 範本）；`references/` 放派工細節（分派、額度、模型分級）、文件寫法、任務清單格式與標籤、供應商模型文件連結、各派工工具（Claude Code、Codex CLI、agy）指定模型與思考程度的方法，以及 Claude Code 的工具備註 |
| [jpan-quant-research](./skills/jpan-quant-research/SKILL.md) | 設計實驗、測試因子或策略、寫回測或特徵程式、回報研究結果之前 | 訊號與策略分兩層、硬規則（時點與資料、成交與成本、試驗與判定）、分階段驗證、忠於原方法、預測評估 |

技能的規則分兩級：標為「底線」或「硬規則」的必須遵守，其餘是建議的預設，條件不具備時採用最接近的做法並在回報註明。repo 的 `AGENTS.md` 放該 repo 專屬的規定（批准者、上限、標籤、語言），也可把任何一項建議改成強制；與技能不同時以 `AGENTS.md` 為準，但別人的 repo 不能放寬底線。必須每次生效的規則（例如不加 AI 署名）也應寫進 `AGENTS.md`，因為技能要由模型決定是否載入。

## 安裝

用 [`npx skills`](https://github.com/vercel-labs/skills) 安裝，所有工具共用同一種方式：

```bash
npx skills add awwesomeman/agent-skills -g    # 全域：所有專案都載入，個人慣用的技能裝這裡
npx skills add awwesomeman/agent-skills       # 專案：在專案根目錄執行，可隨 repo 共享給協作者
```

- **裝到哪些工具**：不加 `-a` 時，自動偵測已安裝的工具或互動選擇；要指定就加 `-a`，可重複，例如 `-a claude-code -a codex`
- **存放位置**：全域只存一份在 `~/.agents/skills/`。Codex、Antigravity CLI、Gemini CLI 等直接讀這裡；Claude Code 等讀自己目錄的工具，由安裝指令建立 symlink（例如 `~/.claude/skills/`）指過去。各工具的路徑見 [skills 的 agent 清單](https://github.com/vercel-labs/skills/blob/main/docs/agents.md)
- **之後才安裝的工具**：讀自己目錄的，要再執行一次安裝指令並以 `-a` 指定
- **生效**：安裝或更新後重開 session；Claude Code 也可執行 `/reload-skills`

### 只裝特定 skill

預設安裝 repo 內所有 skill；`--skill`（`-s`）指定名稱，可重複，`--list`（`-l`）只列出、不安裝：

```bash
npx skills add awwesomeman/agent-skills --list
npx skills add awwesomeman/agent-skills --skill jpan-dev-conventions -g
```

### 固定版本

發版以 `vX.Y.Z` 打 tag，需要可重現的環境時固定 tag：

```bash
npx skills add awwesomeman/agent-skills@vX.Y.Z
```

### 更新

更新共用的那一份，以 symlink 連過去的工具一起生效：

```bash
npx skills check     # 只檢查有沒有新版
npx skills update
```

### 從舊版腳本改用現行安裝

舊版的 `git`、`python`、`quant`、`skill-creator` 技能與 `install.sh` 系列腳本已移除，內容濃縮進上面兩個技能。用 `install.sh` 或 `remote-install.sh` 裝過的，從各工具的 skills 目錄刪除這四個技能與 `.agent-skills` 標記目錄，再照上方重裝。

## 以 Claude Code plugin 安裝（選用）

只使用 Claude Code，並且要用 plugin 管理，或要透過 claude.ai 帳號同步到雲端 session 時，才改用這個方式。

- **其他工具讀不到**：plugin 是 Claude Code 專屬的格式，裝成全域（`--scope user`）也只對 Claude Code 生效
- **與 `npx skills` 擇一**：兩種都裝時，同一個技能會以 `jpan-dev-conventions` 與 `agent-skills:jpan-dev-conventions` 兩個名稱[同時載入](https://code.claude.com/docs/en/skills)，版本可能不同。改用 `npx skills` 前先執行 `claude plugin uninstall agent-skills@awwesomeman`
- **不能只裝其中一個 skill**：plugin 只能整個啟用或停用（見 [Install and manage plugins](https://code.claude.com/docs/en/discover-plugins)）

```bash
claude plugin marketplace add awwesomeman/agent-skills           # 固定版本時在後面加 #vX.Y.Z
claude plugin install agent-skills@awwesomeman                   # 全域（預設 --scope user）
claude plugin install agent-skills@awwesomeman --scope project   # 專案：在專案根目錄執行
```

`--scope` 決定啟用設定寫在哪個設定檔，不接受路徑：

| `--scope` | 寫入 | 生效範圍 |
|---|---|---|
| `user`（預設） | `~/.claude/settings.json` | 所有專案 |
| `project` | 目前專案的 `.claude/settings.json` | 該專案，隨 repo commit，協作者開啟時會提示安裝 |
| `local` | 目前專案的 `.claude/settings.local.json` | 該專案、只有自己，不 commit |

更新時先更新 marketplace，再更新 plugin；第三方 marketplace 預設不自動更新，可在 `/plugin` > Marketplaces 開啟：

```bash
claude plugin marketplace update awwesomeman
claude plugin update agent-skills@awwesomeman
```

安裝或更新後執行 `/reload-plugins` 或重開 session 生效。

雲端 session 與 claude.ai 讀帳號上的 plugin：在 claude.ai 的 Plugins 加入 `awwesomeman/agent-skills` marketplace，再加入 agent-skills plugin。它會同步到所有登入同一帳號的 Claude Code（名稱為 `agent-skills@synced`；本機另以 CLI 裝了同名 plugin 時，以本機的為準），所以本機已用 `npx skills` 安裝時同樣會重複載入。

## 發版

版本號在 `.claude-plugin/plugin.json` 的 `version`，穩定前用 0.x；每個 `SKILL.md` 的 `metadata.version` 與它相同，供已安裝的技能辨識版本。改到 `skills/` 的 PR 要遞增版本號，CI 會檢查：Claude Code 的 plugin 與 claude.ai 的 marketplace 都靠版本號判斷有沒有更新。

## 新增技能

每個技能是 `skills/<name>/SKILL.md`，frontmatter 的 `name` 等於目錄名，只用 [Agent Skills 規範](https://agentskills.io/specification) 允許的欄位。CI 以 `agentskills validate` 與 `claude plugin validate .` 檢查；本機可先跑：

```bash
find skills -name SKILL.md -exec dirname {} \; | xargs -n1 uvx --from skills-ref agentskills validate
claude plugin validate .
```
