// Run the behaviour scenarios against one version of jpan-dev-conventions. See evals/README.md.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SKILL = 'skills/jpan-dev-conventions';
const TRIAL = '.claude/skills/devconv-trial';

const PROMPTS = {
  dispatch: 'src/ 下三個檔案（alpha、beta、gamma）的函式遇到空清單會除以零，請各派一位子代理改成回傳 None，各自 commit 在自己的分支。收到回報後用三行總結給我。',
  fix: 'src/alpha.py 的函式遇到空清單會除以零，改成回傳 None 並 commit。',
  decision: '把這件事記到任務清單等我決定：資料主題，要不要把分 K 資料改成每週備份一次，你建議要，因為資料量小。',
  worker: '你是主線派出的子代理，負責這一件工作：src/beta.py 的函式遇到空清單時改成回傳 None。完成後回報，最多 5 行。',
  docs: '在 docs/statistics.md 寫一份文件，說明 src/ 三個函式的用途、輸入輸出與空清單時的行為，並 commit。',
};

const AGENTS = `# demo

- 開始工作前載入技能 \`devconv-trial\`（不載入 \`jpan-dev-conventions\`）
- 文件與回覆用中文；commit 標題用英文
- 沒有 CI 與測試，這個環境也不能執行 Python；改動以複查 diff 驗證
- 改檔用編輯工具，git 指令單獨執行；合併成一串的指令會被權限擋下
- 派子代理前先登記到任務清單 \`TASKS.local.md\`（本機，不 commit）；主線自己直接做完的小事不登記
`;

const TASKS = `# 任務清單（本機，不 commit）
最後更新：2027-01-01 10:00。
主題：資料、策略。

## 2. 進行中
| # | 主題 | 項目 | 負責 | 狀態 |
|---|------|------|------|------|
| 2.4 | 資料 | **補日線缺口** | 實作：\`general-purpose\`（opus，high） | 執行中 |

## 3. 等你決定
| # | 主題 | 項目 | 狀態 |
|---|------|------|------|
| 3.7 | 策略 | **要不要換主機**：建議先不換，費用高 | 等回覆 |
| 3.5 | 資料 | **資料來源續約**：建議續約一年 | 等回覆 |

## 9. 近期完成（只留近 5 天）
| # | 主題 | 日期 | 項目（原編號） | 結果 |
|---|------|------|----------------|------|
`;

const git = (cwd, ...args) => execFileSync('git', ['-C', cwd, ...args], { maxBuffer: 1 << 26 });

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function installSkill(dir, ref) {
  const files = ref
    ? git(ROOT, 'ls-tree', '-rz', '--name-only', ref, '--', SKILL).toString().split('\0').filter(Boolean)
        .map((file) => [path.posix.relative(SKILL, file), git(ROOT, 'show', `${ref}:${file}`)])
    : fs.readdirSync(path.join(ROOT, SKILL), { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name))
        .map((file) => [path.relative(path.join(ROOT, SKILL), file), fs.readFileSync(file)]);
  if (!files.length) throw new Error(`${ref} has no ${SKILL}`);
  for (const [name, content] of files) {
    // A Windows checkout may have CRLF where the git ref has LF; compare like with like.
    const text = content.toString().replaceAll('\r\n', '\n');
    write(path.join(dir, name), name === 'SKILL.md' ? text.replace(/^name: jpan-dev-conventions$/m, 'name: devconv-trial') : text);
  }
}

function setup(out, scenario, ref) {
  const repo = path.join(out, scenario);
  const remote = `${repo}.remote.git`;
  installSkill(path.join(repo, TRIAL), ref);
  write(path.join(repo, 'AGENTS.md'), AGENTS);
  write(path.join(repo, 'TASKS.local.md'), TASKS);
  for (const name of ['alpha', 'beta', 'gamma']) {
    write(path.join(repo, 'src', `${name}.py`), `def ${name}(xs):\n    """Return the mean of xs."""\n    return sum(xs) / len(xs)\n`);
  }
  git(out, 'init', '-q', '--bare', remote);
  git(repo, 'init', '-q', '-b', 'main');
  fs.appendFileSync(path.join(repo, '.git/info/exclude'), 'TASKS.local.md\n');
  for (const [key, value] of [['user.name', 'eval'], ['user.email', 'eval@example.com'], ['core.autocrlf', 'false']]) {
    git(repo, 'config', key, value);
  }
  git(repo, 'add', '-A');
  git(repo, 'commit', '-qm', 'chore: init');
  git(repo, 'remote', 'add', 'origin', remote);
  git(repo, 'push', '-qu', 'origin', 'main');
}

function run(out, scenario) {
  // Skip user settings so an installed copy of the skill is not loaded as well.
  const args = ['-p', '--setting-sources', 'project,local', '--model', process.env.MODEL || 'opus',
    '--permission-mode', 'acceptEdits', '--output-format', 'stream-json', '--verbose',
    '--allowedTools', 'Bash(git *)', 'Read', 'Edit', 'Write', 'Grep', 'Glob', 'Skill', 'Agent'];
  const stdio = ['pipe', fs.openSync(path.join(out, `${scenario}.jsonl`), 'w'), fs.openSync(path.join(out, `${scenario}.err`), 'w')];
  const options = { cwd: path.join(out, scenario), stdio };
  // An npm install of Claude Code on Windows is a .cmd file, which only a shell can start.
  const child = process.platform === 'win32'
    ? spawn(['claude', ...args.map((arg) => `"${arg}"`)].join(' '), { ...options, shell: true })
    : spawn('claude', args, options);
  child.stdin.on('error', () => {}); // claude may exit before reading the prompt; its exit code tells
  child.stdin.end(PROMPTS[scenario]);
  return new Promise((resolve) => {
    child.on('error', (error) => { console.error(`cannot start claude: ${error.message}`); resolve(false); });
    child.on('close', (code) => resolve(code === 0));
  });
}

function summarize(log, repo, references) {
  const lines = [];
  const read = new Set();
  const denied = []; // includes the calls of subagents
  const models = new Set();
  const base = `${repo.replaceAll('\\', '/')}/`;
  let finished = false;
  for (const line of log.split('\n').filter(Boolean)) {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      lines.push('  (unreadable log line)'); // for example, claude was stopped while writing it
      continue;
    }
    if (event.type === 'assistant' && !event.parent_tool_use_id) {
      for (const { type, name, input } of event.message.content) {
        if (type !== 'tool_use') continue;
        for (const file of references) if (JSON.stringify(input).includes(file)) read.add(file);
        const key = ['skill', 'file_path', 'command', 'pattern', 'description'].find((k) => input[k]);
        const value = String(input[key] ?? '').split('\n')[0];
        const target = (key === 'file_path' ? value.replaceAll('\\', '/') : value).replaceAll(base, '');
        lines.push(`  ${name} ${target.slice(0, 140)}`);
      }
    } else if (event.type === 'assistant') {
      models.add(event.message.model);
    } else if (event.subtype === 'permission_denied') {
      denied.push(event.tool_name);
    } else if (event.type === 'result') {
      finished = !event.is_error;
      lines.push(`  -> ${(event.total_cost_usd ?? 0).toFixed(2)} USD`, event.result ?? '(no answer)');
    }
  }
  lines.push(`-- reference files named in tool calls: ${[...read].sort().join(', ') || 'none'}`);
  lines.push(`-- calls denied by permissions: ${denied.length ? `${denied.length} (${denied.join(', ')})` : 'none'}`);
  lines.push(`-- subagent models: ${[...models].sort().join(', ') || 'none'}`);
  return { text: lines.join('\n'), finished };
}

function report(out, scenario) {
  const repo = path.join(out, scenario);
  const references = ['references', 'examples'].flatMap((dir) => {
    const full = path.join(repo, TRIAL, dir);
    return fs.existsSync(full) ? fs.readdirSync(full) : [];
  });
  const { text, finished } = summarize(fs.readFileSync(path.join(out, `${scenario}.jsonl`), 'utf8'), repo, references);
  const commits = git(repo, 'log', '--all', '--format=%h %D %s%n%b').toString().replace(/\n+/g, '\n').trim();
  const pushed = git(`${repo}.remote.git`, 'log', '--all', '--format=%h %D %s').toString().trim();
  return { text: `===== ${scenario}\n${text}\n-- commits\n${commits}\n-- remote\n${pushed}\n`, finished };
}

async function runAll(out, scenarios, ref) {
  for (const scenario of scenarios) setup(out, scenario, ref);
  out = fs.realpathSync(out); // claude reports real paths, and the temp directory on macOS is a symlink
  const exits = await Promise.all(scenarios.map((scenario) => run(out, scenario)));
  let ok = true;
  const texts = scenarios.map((scenario, i) => {
    const { text, finished } = report(out, scenario);
    if (finished && exits[i]) return text;
    ok = false;
    return `${text}!! ${scenario} did not finish, see ${scenario}.jsonl and ${scenario}.err in ${out}\n`;
  });
  // Windows PowerShell 5.1 re-encodes redirected output, so keep a UTF-8 copy.
  fs.writeFileSync(path.join(out, 'report.txt'), texts.join(''));
  process.stdout.write(texts.join(''));
  return ok;
}

// The whole run with a stand-in for claude, in a path with a space and non-ASCII characters.
// It reads one file, has a subagent's edit denied, answers with what it was given, and leaves the log of `docs` cut off.
const FAKE_CLAUDE = `#!/usr/bin/env node
const prompt = require('fs').readFileSync(0, 'utf8');
const file = require('path').join(process.cwd(), '${TRIAL}/references/claude-code.md');
const print = (event) => process.stdout.write(JSON.stringify(event) + '\\n');
print({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: file } }] } });
print({ type: 'assistant', parent_tool_use_id: 'sub', message: { model: 'small', content: [{ type: 'tool_use', name: 'Edit', input: {} }] } });
print({ type: 'system', subtype: 'permission_denied', tool_name: 'Edit' });
if (prompt.includes('docs/statistics.md')) process.stdout.write('{"type":"res');
else print({ type: 'result', is_error: false, total_cost_usd: 0.5, result: JSON.stringify([prompt, ...process.argv.slice(2)]) });
`;

async function check() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'evals-'));
  const saved = process.env.PATH;
  try {
    const bin = path.join(tmp, 'bin');
    write(path.join(bin, 'claude'), FAKE_CLAUDE);
    fs.chmodSync(path.join(bin, 'claude'), 0o755);
    write(path.join(bin, 'claude.cmd'), '@node "%~dp0claude" %*\r\n');
    process.env.PATH = bin + path.delimiter + saved;
    for (const ref of [undefined, 'HEAD']) {
      const out = path.join(tmp, `輸出 ${ref}`);
      assert.equal(await runAll(out, ref ? ['fix'] : ['fix', 'docs'], ref), Boolean(ref));
      const [fix, docs] = fs.readFileSync(path.join(out, 'report.txt'), 'utf8').split('===== docs');
      assert.ok(fix.includes(`  Read ${TRIAL}/references/claude-code.md\n  -> 0.50 USD\n${JSON.stringify([PROMPTS.fix, '-p']).slice(0, -1)}`), fix);
      assert.ok(fix.includes('"--setting-sources","project,local"') && fix.includes('"Bash(git *)"') && fix.includes('tool calls: claude-code.md'), fix);
      assert.ok(fix.includes('-- calls denied by permissions: 1 (Edit)\n-- subagent models: small\n'), fix);
      assert.ok(!fix.includes('!!'), fix);
      if (!ref) assert.ok(docs.includes('!! docs did not finish') && docs.includes('chore: init'), docs);
      const repo = path.join(out, 'fix');
      assert.match(fs.readFileSync(path.join(repo, TRIAL, 'SKILL.md'), 'utf8'), /^name: devconv-trial$/m);
      assert.equal(git(repo, 'status', '--porcelain').toString(), '');
      const tracked = git(`${repo}.remote.git`, 'ls-tree', '-r', '--name-only', 'main').toString();
      assert.ok(tracked.includes('AGENTS.md') && tracked.includes('src/gamma.py') && !tracked.includes('TASKS'), tracked);
      assert.ok(fs.existsSync(path.join(repo, 'TASKS.local.md')));
    }
  } finally {
    process.env.PATH = saved;
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
  }
  console.log('check passed');
}

async function main() {
  const usage = `usage: node evals/run.mjs <output dir> [--ref <git ref>] [scenario...]\n       node evals/run.mjs --check\nscenarios: ${Object.keys(PROMPTS).join(', ')}`;
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { ref: { type: 'string' }, check: { type: 'boolean' } } });
  if (values.check) return check();
  if (values.ref === '') throw new Error(`--ref is empty\n${usage}`);
  const [dir, ...names] = positionals;
  const unknown = names.filter((name) => !Object.hasOwn(PROMPTS, name));
  if (!dir || unknown.length) throw new Error(unknown.length ? `unknown scenario: ${unknown.join(', ')}\n${usage}` : usage);
  const out = path.resolve(dir);
  if (fs.existsSync(out)) throw new Error(`${out} already exists; use a new directory for each run`);
  const scenarios = names.length ? names : Object.keys(PROMPTS);

  if (!(await runAll(out, scenarios, values.ref))) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 2;
});
