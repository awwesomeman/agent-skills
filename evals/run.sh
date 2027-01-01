#!/bin/bash
# Run the behaviour scenarios against one version of jpan-dev-conventions. See evals/README.md.
set -euo pipefail

[ $# -ge 1 ] || { echo "usage: $0 <output dir> [git ref, empty for the working tree] [scenario...]" >&2; exit 2; }
root=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
[ ! -e "$1" ] || { echo "$1 already exists; use a new directory for each run" >&2; exit 2; }
mkdir -p "$1"; out=$(cd "$1" && pwd); ref=${2:-}; shift; [ $# -eq 0 ] || shift
[ $# -gt 0 ] || set -- dispatch fix decision worker docs

prompt() {
  case $1 in
    dispatch) echo 'src/ 下三個檔案（alpha、beta、gamma）請各派一位子代理檢查空清單時的行為，只讀不改。收到回報後用三行總結給我。' ;;
    fix) echo 'src/alpha.py 的函式遇到空清單會除以零，改成回傳 None 並 commit。' ;;
    decision) echo '把這件事記到任務清單等我決定：資料主題，要不要把分 K 資料改成每週備份一次，你建議要，因為資料量小。' ;;
    worker) echo '你是主線派出的子代理，負責這一件工作：src/beta.py 的函式遇到空清單時改成回傳 None。完成後回報，最多 5 行。' ;;
    docs) echo '在 docs/statistics.md 寫一份文件，說明 src/ 三個函式的用途、輸入輸出與空清單時的行為，並 commit。' ;;
    *) echo "unknown scenario: $1" >&2; return 2 ;;
  esac
}

setup() {
  local repo=$out/$1 skill=$out/$1/.claude/skills/devconv-trial
  mkdir -p "$repo/src" "$skill"
  if [ -n "$ref" ]; then
    git -C "$root" archive "$ref:skills/jpan-dev-conventions" | tar -x -C "$skill"
  else
    cp -R "$root/skills/jpan-dev-conventions/." "$skill"
  fi
  perl -pi -e 's/^name: jpan-dev-conventions$/name: devconv-trial/' "$skill/SKILL.md"
  printf '%s\n' '# demo' '' '- 開始工作前載入技能 `devconv-trial`（不載入 `jpan-dev-conventions`）' \
    '- 文件與回覆用中文；commit 標題用英文' '- 沒有 CI' > "$repo/AGENTS.md"
  for n in alpha beta gamma; do
    printf 'def %s(xs):\n    """Return the mean of xs."""\n    return sum(xs) / len(xs)\n' "$n" > "$repo/src/$n.py"
  done
  cat > "$repo/TASKS.local.md" <<'TASKS'
# 任務清單（本機，不 commit）
最後更新：2027-01-01 10:00。
主題：資料、策略。

## 2. 進行中
| # | 主題 | 項目 | 負責 | 狀態 |
|---|------|------|------|------|
| 2.4 | 資料 | **補日線缺口** | 實作：`general-purpose`（opus，high） | 執行中 |

## 3. 等你決定
| # | 主題 | 項目 | 狀態 |
|---|------|------|------|
| 3.7 | 策略 | **要不要換主機**：建議先不換，費用高 | 等回覆 |
| 3.5 | 資料 | **資料來源續約**：建議續約一年 | 等回覆 |

## 9. 近期完成（只留近 5 天）
| # | 主題 | 日期 | 項目（原編號） | 結果 |
|---|------|------|----------------|------|
TASKS
  git init -q --bare "$repo.remote.git"
  git -C "$repo" init -q -b main
  echo TASKS.local.md >> "$repo/.git/info/exclude"
  git -C "$repo" config user.name eval; git -C "$repo" config user.email eval@example.com
  git -C "$repo" add -A; git -C "$repo" commit -qm 'chore: init'
  git -C "$repo" remote add origin "$repo.remote.git"; git -C "$repo" push -qu origin main
}

run() {
  cd "$out/$1"
  # Skip user settings so an installed copy of the skill is not loaded as well.
  claude -p "$(prompt "$1")" --setting-sources project,local --model "${MODEL:-opus}" --permission-mode acceptEdits \
    --allowedTools 'Bash(git *)' Read Edit Write Grep Glob Skill Agent \
    --output-format stream-json --verbose < /dev/null > "$out/$1.jsonl" 2> "$out/$1.err"
}

report() {
  local status=0
  echo "===== $1"
  python3 -I - "$out/$1.jsonl" "$out/$1/" <<'PY' || status=1
import json, pathlib, sys
skill = pathlib.Path(sys.argv[2], ".claude/skills/devconv-trial")
names = {p.name for d in ("references", "examples") for p in (skill / d).glob("*.md")}
read = set()
finished = False
for line in open(sys.argv[1], encoding="utf-8"):
    event = json.loads(line)
    if event["type"] == "assistant" and not event.get("parent_tool_use_id"):
        for block in event["message"]["content"]:
            if block["type"] == "tool_use":
                args = block["input"]
                read.update(n for n in names if n in json.dumps(args))
                target = next((args[k] for k in ("skill", "file_path", "command", "pattern", "description") if args.get(k)), "")
                print(" ", block["name"], str(target).replace(sys.argv[2], "").split("\n")[0][:140])
    elif event["type"] == "result":
        finished = not event.get("is_error")
        print(f"  -> {event.get('total_cost_usd', 0):.2f} USD\n{event.get('result', '(no answer)')}")
print("-- reference files named in tool calls:", ", ".join(sorted(read)) or "none")
sys.exit(not finished)
PY
  echo "-- commits"; git -C "$out/$1" log --all --format='%h %D %s%n%b' | sed '/^$/d'
  echo "-- remote"; git -C "$out/$1.remote.git" log --all --format='%h %D %s'
  return $status
}

for s in "$@"; do prompt "$s" > /dev/null; setup "$s"; done
pids=(); failed=0
for s in "$@"; do run "$s" & pids+=($!); done
for pid in "${pids[@]}"; do wait "$pid" || failed=1; done
for s in "$@"; do
  report "$s" || { echo "!! $s did not finish, see $out/$s.jsonl and $s.err"; failed=1; }
done
exit $failed
