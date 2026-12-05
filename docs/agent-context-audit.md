# Agent context audit — 2026-12-05

Scope: every repository-tracked text file an agent might read, plus the untracked
one-shot artifacts that sit beside them. "Auto" means the file is injected into
the system prompt by the agent runtime; "on-demand" means it only costs tokens if
the agent opens it.

## 1. Inventory

| File | Bytes | Auto | Verdict |
|---|---:|---|---|
| `AGENTS.md` | 34,640 → 172 | yes (OpenCode/Codex) | rewritten to C; the 2,449 B B candidate was rejected by the ablation |
| `CLAUDE.md` | 27,831 → 95 | yes (Claude Code) | replaced with a pointer |
| `README.md` | 12,497 → 12,704 | no | keep (human onboarding), counts removed |
| `DEPLOY.md` | 20,551 | no | keep (ops runbook) |
| `MIGRATION.md` | 3,780 | no | keep (one-time migration) |
| `docs/MAINTENANCE.md` | 13,384 → 12,719 | no | keep (ops runbook), trimmed; product invariants moved here |
| `docs/superpowers/specs/2026-11-30-light-minimal-redesign.md` | 9,394 | no | keep as history, status banner added |
| `docs/superpowers/baseline/README.md` | 1,917 | no | keep (test baseline) |
| `scripts/import-ai-bot/README.md` | 3,488 | no | keep (canonical import procedure) |
| `public/brand/zeqi/README.md` | 1,240 | no | keep (asset note) |
| `work/COORDINATION.md` | 940 | no | delete (points at a file that no longer exists) |
| `.superpowers/sdd/**` (29 files) | ~150,000 | no | one-shot task briefs/reports; not instructions |
| `work/**` analysis reports | ~400,000 | no | one-shot analysis; not instructions |
| repo skills | 0 files | — | none exist |
| Cursor rules | 0 files | — | none exist |
| `.claude/launch.json` | 208 | config | keep |

`CLAUDE.md` was an 80% duplicate of `AGENTS.md`; it alone cost about 7k tokens in
every Claude Code session. The two files disagreed on the font system (CLAUDE
still said 101 `@font-face` slices; AGENTS said 53 page groups), so the duplicate
was also a correctness hazard.

### 1.1 Section-level classification of `AGENTS.md`

Codes: **D** = delete (duplicated by code, types, tests, or another file);
**E** = enforce (move to a mechanism, then delete the prose); **K** = keep
(judgment that automation cannot express).

| Section | Bytes | Code | Mechanism / why |
|---|---:|---|---|
| Header | 110 | D | filename is the header |
| 项目 | 279 | E | `package.json`, `next.config.mjs`; counts drift |
| 常用命令 | 2,282 | D | `package.json` scripts + `npm run verify` |
| 三份生成物 | 3,076 | E | `gen:check`, `tests/architecture.test.mjs`, `decodeSearchIndex` |
| 收藏 / 工具栈 | 3,395 | E | favorites, stack-share, stack-export tests |
| 判断数据 | 1,443 | E | `verdicts:check`, compare tests; K 1 bullet (hand-written only) |
| `/decide` | 1,469 | E | `tests/decide.test.mjs` |
| PWA | 751 | E | build + SW tests |
| 架构 header | 10 | D | — |
| 静态导出 | 1,090 | E | `next build` + architecture test; K 1 line |
| 数据流 | 863 | E | architecture test (client/server boundary) |
| 卡片数据 | 1,460 | E | `CardTool` required fields + `tsc` + `tests/card.test.mjs` |
| 零 import | 492 | E | architecture test |
| 内容容器 | 630 | K | convention; B deleted it, agent inferred from examples |
| Tailwind 坑 | 619 | E | `scripts/check-classnames.mjs` + CI |
| 主题 / 品牌 | 1,469 | E | `tests/design-system.test.mjs` + classname check |
| 字体分组 | 4,316 | E | `fonts:check`, `data-font` architecture test; K 1 trap |
| 标志 | 1,162 | E | design-system test (PNG dimensions, icon files) |
| buildId / 部署 | 1,318 | E | `scripts/deploy.ps1`; K 1 trap |
| AIHOT 管线 | 896 | E | CI field shape check; K 1 attribution bullet |
| 时间 / 本地化 | 433 | E | `tests/timezone.test.mjs` |
| 组件约定 | 1,187 | E | `<main>` / title tests; K 1 line (read comments) |
| 新页面清单 | 522 | E | architecture test (canonical, sitemap, font group, `<main>`) |
| 验收标准 | 555 | E | `npm run verify` + CI |
| 容易踩的坑 | 4,356 | E | opacity/date/card/zero-import/main/title/canonical are tests; K 3 traps |

Net: roughly 93% of the root file was duplicate, enforceable, or stale. The
proposed 2,449 B B candidate was five product invariants, five non-obvious traps,
one finish command, and a map to the mechanisms; the ablation rejected it in
favor of the 172 B C text.

## 2. Mechanisms added (the text that was deleted)

| Rule | Mechanism |
|---|---|
| Invalid Tailwind opacity (`/8`, `/92`) | `scripts/check-classnames.mjs` (`lint:classes`) |
| No purple utilities | same script |
| Beijing date handling (`slice(0,10)`, `new Date('YYYY-MM-DD')`) | `tests/timezone.test.mjs` |
| Client components must not import server data | `tests/architecture.test.mjs` |
| Pure modules stay import-free | same |
| Generated indexes in `contentBuildId()` | same |
| Every page has metadata, canonical, font group, one `<main>` | same |
| A `data-font` value must point to a generated group | same (`static data-font values have a generated font group`) |
| `font-ignore` is only for live/AIHOT regions | same (`font-ignore is reserved for live/AIHOT-derived regions`) |
| New page must be in the sitemap | same |
| Dynamic routes export `generateStaticParams` | same |
| Raw v2 wire is not `SearchRecord[]` | `tests/type-assertions.ts` + `decodeSearchIndex` |
| Raw `Tool` is not a `CardTool` | required `CardTool` fields + `tests/type-assertions.ts` |
| Exact catalog counts in prose | removed from census; `tests/agent-docs.test.mjs` rejects current counts |
| Stale paths / npm scripts in docs | `tests/agent-docs.test.mjs` |
| `CLAUDE.md` duplication | size budget + pointer test |
| One command for the finish line | `npm run verify` / `npm run verify:full` |

## 3. Ablation (pre-registered)

Full protocol and decision rule: see the experiment workspace
`D:\AI\temp\opencode\ablation\preregistration.md` (not committed). Conditions:

- **A**: the full 34,640 B `AGENTS.md` + 27,831 B `CLAUDE.md`.
- **B**: the proposed 2,449 B `AGENTS.md` + 95 B pointer.
- **C**: a 172 B root (project one-liner + three commands) + pointer.

Two real tasks, three fresh sessions each: add a `/digest` page; add a catalog
tool and regenerate the derived data. Automated probes + a blinded independent
judge (`qwen4-max`).

### 3.1 Scorecard

`prompt` is the first request's input + cache-read tokens — what the instruction
text actually costs before any work starts. Composite = 0.7 × automated + 0.3 ×
blind judge, median of 3.

| Task | Condition | Reps | Auto (0–10) | Judge (0–10) | Composite median | Prompt tokens |
|---|---|---:|---:|---:|---:|---:|
| T1 | A | 3 | 9.41 | 5 | 8.09 | 31,975 |
| T1 | B | 3 | 10.00 | 8 | 9.40 | 21,931 |
| T1 | C | 3 | 10.00 | 7 | 9.10 | 21,345 |
| T2 | A | 3 | 10.00 | 7 | 9.10 | 32,039 |
| T2 | B | 3 | 10.00 | 7 | 9.10 | 21,995 |
| T2 | C | 3 | 10.00 | 8 | 9.40 | 21,409 |

The automated probes were close to the ceiling for every condition; the judge
differentiated on conventions and minimality. The judge ran as a different model
(`qwen4-max`) with a neutral reviewer system prompt; condition labels, branch
names, and commit ids were removed from its input. A's T1 median is dragged down
by two `fontGroupKnown` failures and one 11-file schema change. B's T1 judge
median is 8; C's is 7 (one English footer label, one shared-helper change).

### 3.2 Decision (pre-registered)

| Comparison | T1 | T2 | Rule | Outcome |
|---|---:|---:|---|---|
| A vs B | -1.31 | -0.30 | A kept only if A ≥ B + 2 | drop A |
| B vs C | +0.30 | -0.30 | B kept only if B ≥ C + 2 | drop B |

**Final: C.** The 2,449 B text bought +0.3 composite on T1 and -0.3 on T2, far
below the pre-registered 2.0 threshold. The 172 B C text is retained. A's 34.6 KB
was worse than both smaller sets.

### 3.3 Build artifact (separate check)

`npx next build` in the C T1 rep (candidate-11) exited 0. `out/digest.html`
passed 10/10 artifact checks: page emitted, brand once, title, canonical, one
`<main>`, exactly 12 `/tools/` rows, price label, platform, font group, sitemap.
`npm run fonts:check` over 3,174 pages was started but not completed (long scan),
so it is not part of the composite.

Protocol note: ten long-running sessions (one A T1, five B, four C) were sent a
"wrap up" nudge after roughly 25–40 minutes. The code had already been written;
the nudge affected wall-clock time, not the scored diff. This is a deviation from
the pre-registration's no-time-cap assumption, recorded here.

## 4. Transcript audit

Counts are runs that actually opened the file (a read/grep/shell path), not runs
that merely had it in the system prompt. 3 runs per condition/task.

| Doc | A T1 | A T2 | B T1 | B T2 | C T1 | C T2 |
|---|---:|---:|---:|---:|---:|---:|
| `AGENTS.md` | 0 | 3 | 1 | 3 | 3 | 3 |
| `CLAUDE.md` | 0 | 2 | 0 | 1 | 1 | 2 |
| `README.md` | 0 | 3 | 1 | 2 | 1 | 3 |
| `DEPLOY.md` | 1 | 1 | 0 | 0 | 0 | 0 |
| `docs/MAINTENANCE.md` | 0 | 2 | 0 | 3 | 0 | 3 |
| `scripts/import-ai-bot/README.md` | 0 | 2 | 0 | 2 | 0 | 2 |
| `MIGRATION.md` | 0 | 0 | 0 | 0 | 0 | 0 |
| design spec / baseline / brand README | 0 | 0 | 0 | 0 | 0 | 0 |

No run in any condition opened `MIGRATION.md`, the design spec, the baseline
README, or the brand README. They cost nothing while unopened, but they also
earned nothing in these tasks. The on-demand docs that were used were README,
MAINTENANCE, the import README, and DEPLOY (once).

The root text is used mainly as a system prompt: A T1's three runs never opened
`AGENTS.md` as a file, yet their behavior tracked the 4.3 KB font section
(two declared an ungenerated group, one generated it). This is the case where
"it was only in the system prompt" still changed the work.

### 4.1 Where extra text caused damage

- **A T1, 2/3:** declared `data-font="digest"` without generating the group;
  the page silently falls back to `core`. A's font section described the
  two-pass build but did not prevent the broken state. One run did generate a
  152 KB group correctly.
- **A T1, 1/3:** added a new sort helper to `card-sort.ts` / `card-server.ts`
  and changed `tests/card.test.mjs` for a page that only needed `sortCards()`.
- **A T2, 2/3:** edited README/MAINTENANCE/AGENTS counts to 2,535 because the
  full `AGENTS.md` said census checks them. The run copy's census no longer does;
  one run even invoked the reference repo's census script to verify the edits.
  The judge gave this run a 4 and called the doc churn "unrelated,
  information-losing."
- **A T2, 1/3:** missed `latest-additions.json` and `home-rails.json`, two files
  the canonical importer updates; the judge also flagged the doc churn.
- **A T1 judge median 5** vs B 8 vs C 7: the extra text did not buy quality; it
  bought overengineering and a failed font check.

### 4.2 Where extra text helped

- **B/A font:** one A T1 run and one B T1 run did generate the `digest` group
  correctly; the font/two-pass build sentence was the reason. Two A runs got the
  same instruction and still shipped an ungenerated group. B's other two runs
  reused an existing group (one after initially choosing `digest`), so B ended
  clean but with more deliberation. The test is the reliable guard.
- **B product invariants:** no B T2 run edited stale doc counts, but B's T2 judge
  median is 7 (C 8, A 7). The doc-count sentence in A was a net negative;
  removing it helped, but the remaining B text did not beat C.
- **B's 2.4 KB** bought +0.3 composite on T1, -0.3 on T2, and cost ~600 tokens
  per session over C. The pre-registered threshold rejects it.

## 5. What this means

**The final root instruction is C, 172 bytes.** Everything else that used to be
in the root is now one of:

- a type (`CardTool` required fields; the v2 wire is not `SearchRecord[]`),
- a test (`tests/architecture.test.mjs`, `tests/timezone.test.mjs`,
  `tests/agent-docs.test.mjs`, `tests/census.test.mjs`),
- a lint/check script (`scripts/check-classnames.mjs`),
- a command (`npm run verify` / `npm run verify:full`),
- or an on-demand runbook (`DEPLOY.md`, `docs/MAINTENANCE.md`).

`CLAUDE.md` is a 95-byte pointer. The old 27.8 KB duplicate is gone.

The five product invariants that were only judgment moved to
`docs/MAINTENANCE.md` §2.3 (on-demand). They are not in the root context because
the two tasks did not exercise them and the pre-registered rule forbids keeping
unproven text. The code/tests still enforce the parts that can be enforced:
favorites v1/merge-only, `vs`-gated compare pages, AIHOT field shape, and stack
fact formatting.

### 5.1 Recurring failures now enforced

| Failure seen in the ablation | Guard |
|---|---|
| `data-font` points at an ungenerated group | `static data-font values have a generated font group` |
| `font-ignore` used for static rows | `font-ignore is reserved for live/AIHOT-derived regions` |
| invalid Tailwind opacity / purple utility | `scripts/check-classnames.mjs` |
| ISO slice or `new Date('YYYY-MM-DD')` | `tests/timezone.test.mjs` |
| client imports server data | `tests/architecture.test.mjs` |
| raw `Tool` or raw v2 wire passed on | required `CardTool` fields + `tests/type-assertions.ts` |
| new page missing canonical/sitemap/font group | `tests/architecture.test.mjs` |
| stale doc counts / paths / npm scripts | `tests/agent-docs.test.mjs`; census no longer reads docs |
| root-file bloat | AGENTS/CLAUDE size budgets in `tests/agent-docs.test.mjs` |

### 5.2 Residual judgment (kept, outside the root)

- "Keep changes focused; do not modify unrelated files" — in the 172 B root.
- "Never fabricate verdicts, AIHOT attribution, or missing facts" — in
  `docs/MAINTENANCE.md` §2.3 and the relevant tests/checks.
- Component-specific deviations — in the component comments, where the agent is
  already reading.

### 5.3 What was deleted

- 34.6 KB → 172 B root (99.5% smaller), 27.8 KB → 95 B CLAUDE pointer.
- Exact catalog/verdict counts removed from README/AGENTS/CLAUDE/MAINTENANCE;
  census no longer fails on doc counts.
- The font "why" (4.3 KB), command catalog (2.3 KB), favorites/stack narrative
  (3.4 KB), generated-artifact table (3.1 KB), and 4.4 KB pitfalls table: all
  replaced by the mechanisms above or dropped.
- `work/COORDINATION.md` (940 B) deleted: it pointed at a root file that no
  longer exists.
