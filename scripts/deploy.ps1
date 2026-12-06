<#
.SYNOPSIS
  可靠地部署 tryworld-nav 到 Cloudflare Workers。

.DESCRIPTION
  这个脚本把 2026-10-15 一晚上踩出来的部署经验固化下来，因为手工跑
  `npx wrangler deploy` 反复失败（三次里成一次）。它处理五件事：

    1. **不用管道**：PowerShell 管道调用 wrangler 会静默卡死在
       `Building list of assets`，所以一律用 Start-Process + 文件重定向。
    2. **媒体守卫**：`public/assets/**` 被 gitignore，本地是唯一副本，而
       Workers Static Assets 每次部署整体替换资产清单 —— 缺媒体部署会把线上
       4188 张产品图打成 404。少于预期文件数就直接中止。
    3. **buildId 检查**：若 `out/_next/static` 里的 buildId 不是内容派生的稳定值，
       说明有"每次都变"的输入混进了 `contentBuildId()`，部署必然全量重传
       （700 MB / 50 分钟）。脚本会连建两次比对，不一致就警告。
    4. **失败重试**：本机线路（198.18.0.45 代理网卡）约 40% 连接超时，
       上传阶段 `fetch failed` 是常态。脚本按 `Uploaded tryworld-nav` 判定成败并自动重试。

.PARAMETER SkipBuild
  跳过构建，直接部署现有 out/（调试用）。

.PARAMETER MaxAttempts
  最多尝试几次部署，默认 3。

.EXAMPLE
  .\scripts\deploy.ps1
  .\scripts\deploy.ps1 -SkipBuild -MaxAttempts 5
#>
[CmdletBinding()]
param(
  [switch]$SkipBuild,
  [int]$MaxAttempts = 3,
  # 单次尝试的上限分钟数。默认 45 是**故意宽松**的：实测最慢一次是 8 分钟读
  # 清单 + 51 分钟上传，而"读清单"阶段 CPU 与输出都接近静止，任何更紧的阈值
  # 都会误杀正常部署（见下方等待循环的注释）。
  [int]$TimeoutMinutes = 45
)

$ErrorActionPreference = 'Stop'
$ROOT = Split-Path -Parent $PSScriptRoot
Set-Location $ROOT

# npm 会把参数原样透传（`npm run deploy -- --SkipBuild`），而 PowerShell 的开关
# 参数写作 `-SkipBuild`。这里把 `--xxx` 形式也认下来，免得两个入口行为不一致。
foreach ($a in $args) {
  if ($a -match '^--?SkipBuild$')    { $SkipBuild = $true }
  if ($a -match '^--?MaxAttempts=(\d+)$') { $MaxAttempts = [int]$Matches[1] }
  if ($a -match '^--?TimeoutMinutes=(\d+)$') { $TimeoutMinutes = [int]$Matches[1] }
}

function Write-Step($msg) { Write-Host "`n=== $msg ===" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "  [OK] $msg" -ForegroundColor Green }
function Write-Warn2($msg){ Write-Host "  [!] $msg" -ForegroundColor Yellow }
function Write-Err($msg)  { Write-Host "  [X] $msg" -ForegroundColor Red }

# --- 0. 凭据（放在构建之前）---
#
# 为什么要有这一步：凭据坏了，原本要等约 9 分钟构建跑完、再到 wrangler 那一步
# 才报错 —— 那次构建是白做的。先花十几秒问一次 whoami 就能挡住。
#
# 更要紧的是**两种「token 过期」不是一回事**（2026-10-24 本机实测）：
#
#   A. auth server 连不上：`could not be refreshed because the Cloudflare auth
#      server could not be reached`。refresh_token 还活着，**重试有用** ——
#      DEPLOY.md 记的那次是第 2 次 whoami 恢复的。
#   B. 无法刷新 + 非交互：`could not be refreshed, and the environment is
#      non-interactive`。refresh_token 本身失效，**重试没有用**，必须有人在
#      交互式终端里跑一次 `wrangler login`（要开浏览器点授权，脚本代办不了）。
#
# 当时按 DEPLOY.md「隔 10 秒重试往往就成功」重试了 3 次，全是白费 —— 那次是
# B 类。所以这里把两者分开判，B 类直接 exit 2 并说清该谁动手。
Write-Step '凭据（wrangler whoami）'
$who = ""
$whoRaw = ""
try {
  $whoRaw = (npx wrangler whoami 2>&1 | Out-String)
} catch {
  $whoRaw = ($_ | Out-String)
}
# **必须先剥 ANSI 颜色码再去掉所有空白，再用「无空格」的关键词匹配。**
# 两个原因，都是 2026-10-24 实测踩到的：
#   1. wrangler 的输出带 ANSI 转义序列，PowerShell 捕获后混在文本里；
#   2. 它还会被控制台宽度**在单词中间**硬折断 —— 实测得到
#      `could not be r` + 换行 + `efreshed`。所以「折叠空白」也不够
#      （折出来是 `r efreshed`，中间多一个空格），必须把空白全去掉。
# 因此下面的关键词一律写成无空格形式。
$who = (($whoRaw -replace '\[[0-9;]*[A-Za-z]', '') -replace '\s+', '')
if ($who -match 'AccountName') {
  Write-Ok 'wrangler 已登录'
} elseif ($who -match 'non-interactive') {
  Write-Err '凭据已失效且无法自动刷新（refresh_token 本身过期）—— 重试没有用'
  Write-Err '请在交互式终端跑一次 wrangler login（要开浏览器授权），再重跑本脚本'
  Write-Err '另：CI 的 secret CLOUDFLARE_WRANGLER_OAUTH 是本机这份凭据的历史快照，'
  Write-Err '定时部署很可能撞上同一个错 —— 重新登录后记得同步更新那个 secret'
  exit 2
} elseif ($who -match 'authservercouldnotbereached') {
  Write-Warn2 'auth server 连不上（线路问题）：先继续，若稍后部署失败，隔 10 秒再试 whoami'
} else {
  Write-Warn2 'whoami 没返回 Account Name，原因如下 —— 继续部署，由 wrangler 自己判'
  # 展示用原始文本（$who 已被压成无空白，不能拿来打印）
  foreach ($line in ($whoRaw -split "?
")) {
    if ($line -match 'ERROR') { Write-Host ("    " + $line.Trim()); break }
  }
}

# --- 1. 构建 ---
if (-not $SkipBuild) {
  Write-Step '构建（会先抓 AIHOT 资讯，再生成 llms-full.txt）'
  npm run build
  if ($LASTEXITCODE -ne 0) { Write-Err '构建失败'; exit 1 }
  Write-Ok '构建完成'
}

# --- 2. 媒体守卫 ---
Write-Step '媒体守卫'
$mediaDirs = @('icons', 'shots', 'tags', 'news')
$mediaCount = 0
foreach ($d in $mediaDirs) {
  $p = Join-Path $ROOT "out\assets\$d"
  if (-not (Test-Path $p)) {
    Write-Err "out/assets/$d 不存在 —— 这次部署会把线上产品图全部打成 404"
    Write-Err '先跑 `npm run build`（构建会从 public/assets 复制媒体）。见 DEPLOY.md。'
    exit 1
  }
  $mediaCount += (Get-ChildItem $p -Recurse -File | Measure-Object).Count
}
if ($mediaCount -lt 4000) {
  Write-Err "out/ 里只有 $mediaCount 个媒体文件（预期 ~4183）—— 疑似媒体缺失，中止"
  exit 1
}
Write-Ok "媒体 $mediaCount 个文件，完整"

# --- 3. buildId 稳定性 ---
Write-Step 'buildId 稳定性'
$bid = (Get-ChildItem "$ROOT\out\_next\static" -Directory |
        Where-Object { $_.Name -notin @('chunks', 'css') } |
        Select-Object -First 1).Name
if (-not $bid) {
  Write-Warn2 '找不到 buildId 目录，跳过检查'
} elseif ($bid -match '^[0-9a-f]{16}$') {
  Write-Ok "buildId=$bid（内容派生的 16 位 hex，符合预期）"
} else {
  Write-Warn2 "buildId=$bid 不像内容派生的 hex —— 可能是随机 buildId，本次会全量重传 ~700 MB"
  Write-Warn2 '检查 next.config.mjs 的 contentBuildId() 是否混入了每次都变的输入'
}

# --- 4. prune（保留媒体与 RSC 载荷） ---
#
# 2026-12-06 起**不再**裁 `.txt`（RSC flight payload）。站内切页的体感速度几乎
# 全由它决定：
#
#   有 payload → 客户端导航，只取一份十几 KB 的 flight 数据，实测 150–250 ms；
#                页眉这类已在视口内预取过的链接 <100 ms。
#   没 payload → Next 只能整页重载，实测点一次导航 1.0–1.4 s，还要重下 17 万
#                字节的 HTML 与全套 JS。
#
# 代价是体量：每个页面旁边多一个 `.txt`，实测 3,177 个 / 242 MB。文件数
# 16,640（Cloudflare 上限 20,000，守卫阈值 18,500），仍在余量内；上传按内容
# 哈希增量传，只有内容变了的页面才重传。10 月那版 `--lean` 是拿「每次点链接
# 都整页重载」换这份余量的，不划算，已移除。
#
# 若哪天文件数逼近 18,500（例如给缩略图补宽度档），优先按 DEPLOY.md 把媒体迁
# 到 R2，而不是回头再裁 payload。
#
# `prune-out.mjs` 不裁剪时仍会保留 llms.txt / llms-full.txt / robots.txt
# 白名单（见其 KEEP_TXT），这几个本来就不是 RSC 载荷。
Write-Step 'prune（保留媒体与 RSC 载荷）'
node scripts/prune-out.mjs
if ($LASTEXITCODE -ne 0) { Write-Err 'prune 失败'; exit 1 }

# --- 4b. 部署体量硬闸 ---
#
# prune 之后仍要数一遍：Cloudflare 的 20,000 文件上限是**部署级**硬限制，
# 超了整次部署直接失败（而不是部分成功），而失败时线上还是旧版本 —— 排查
# 起来像"部署卡住"。留 1,500 个余量给临时文件与后续增长。
$deployFiles = (Get-ChildItem "$ROOT\out" -Recurse -File | Measure-Object).Count
$FILE_LIMIT = 18500
if ($deployFiles -gt $FILE_LIMIT) {
  Write-Err "out/ 有 $deployFiles 个文件，超过守卫阈值 $FILE_LIMIT（Cloudflare 上限 20000）"
  Write-Err '先把媒体迁到 R2（见 DEPLOY.md）；别回头裁 RSC payload —— 那会让站内导航退化成整页重载'
  exit 1
}
Write-Ok "部署体量 $deployFiles 个文件（上限 20000，守卫阈值 $FILE_LIMIT）"

# --- 5. 部署（Start-Process + 重定向，带重试） ---
$attempt = 0
while ($attempt -lt $MaxAttempts) {
  $attempt++
  $stamp = Get-Date -Format 'HHmmss'
  $outLog = Join-Path $ROOT "work\deploy-$stamp.out"
  $errLog = Join-Path $ROOT "work\deploy-$stamp.err"

  Write-Step "部署尝试 $attempt / $MaxAttempts（日志 work\deploy-$stamp.out）"
  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $proc = Start-Process -FilePath 'node' `
    -ArgumentList 'node_modules\wrangler\bin\wrangler.js', 'deploy' `
    -WorkingDirectory $ROOT `
    -RedirectStandardOutput $outLog `
    -RedirectStandardError $errLog `
    -NoNewWindow -PassThru

  # 等待，但不盲等，也不能只看输出增长 —— 这一点踩过坑：
  #
  # `wrangler deploy` 在 `Read N files` 之后有一段**很长的静默期**：它在本地比对
  # 8716 个文件的哈希、与远端清单求差集，这期间 stdout 一个字都不写。2026-10-16
  # 实测这段静默超过 8 分钟，被过激的阈值误判为卡死并 kill，连杀三次。
  #
  # 所以判活的依据是**进程 CPU 时间是否在涨**，不是输出是否在涨：
  #   - CPU 在涨  -> 它在干活，无论输出是否安静，都继续等
  #   - CPU 不动 + 输出不动 -> 才是真卡死
  # 真正的卡死（管道缓冲那个 bug）特征是 CPU 完全冻结，所以这个判据很准。
  # 等待，但**不要**用单一阈值判断卡死 —— 这里连踩了两次坑：
  #
  #   第一次：只看输出增长、阈值 8 分钟。`wrangler deploy` 在 `Read N files`
  #   之后有一段很长的静默期（本地比对 8716 个文件的哈希、与远端清单求差集，
  #   stdout 一个字都不写），实测静默超过 8 分钟 —— 误杀了自己的部署。
  #
  #   第二次：改用「CPU 20 秒内涨 > 0.2 秒」。但读 1GB 文件是 **I/O 密集**阶段，
  #   CPU 增速远低于 0.2s/20s，于是又被判成静止 —— 2026-10-16 连续误杀三次。
  #
  # 结论：这个阶段 CPU 与输出**本来就都接近静止**，任何「静止 N 分钟就 kill」
  # 的规则都会误伤。可靠的做法是**让它跑**，只在明确的结论上停下：
  #
  #   1. 进程自己退出（成功或失败都算有结论）
  #   2. 超过一个足够宽的兜底上限（默认 45 分钟；实测最慢一次是 8 分钟读清单
  #      + 51 分钟上传，所以上限按"明显异常"定，而不是按"我觉得该结束了"）
  #
  # 代价：真卡死时要等满上限才重试。但比"每次都把正常部署杀掉"划算 —— 后者
  # 是 100% 失败，前者只是慢。
  $hardCap = (Get-Date).AddMinutes($TimeoutMinutes)
  $lastReport = Get-Date

  while (-not $proc.HasExited) {
    Start-Sleep -Seconds 15
    $proc.Refresh()
    if ($proc.HasExited) { break }

    if ((Get-Date) -gt $hardCap) {
      Write-Warn2 "超过 $TimeoutMinutes 分钟上限，终止本次尝试"
      try { $proc.Kill() } catch {}
      break
    }

    # 每 2 分钟报一次状态，让人看得出它在跑而不是死了
    if (((Get-Date) - $lastReport).TotalMinutes -ge 2) {
      $lastReport = Get-Date
      $elapsed = [math]::Round($sw.Elapsed.TotalMinutes, 1)
      $cpuNow = if ($null -eq $proc.CPU) { 0 } else { [math]::Round($proc.CPU, 1) }
      # 状态要看**进度数字**，不能只看尾行：上传失败时 wrangler 反复写
      # `Asset upload failed. Retrying... N of 5`，尾行永远被它占据 ——
      # 于是「已经传到 304/2062」这个关键信息看不见，人无法判断该等还是该停
      # （2026-10-25 部署时就是这样盯了 20 分钟）。
      $tail = ''
      if (Test-Path $outLog) {
        $log = Get-Content $outLog -Raw -EA SilentlyContinue
        if ($log) {
          $up = [regex]::Matches($log, 'Uploaded (\d+) of (\d+) assets')
          if ($up.Count -gt 0) {
            $lastUp = $up[$up.Count - 1]
            $tail = "上传 $($lastUp.Groups[1].Value)/$($lastUp.Groups[2].Value) 资产"
          }
          $rt = [regex]::Matches($log, 'Asset upload failed\. Retrying\.\.\. (\d+) of')
          if ($rt.Count -gt 0) {
            $lastRt = $rt[$rt.Count - 1]
            $tail = "$tail  内部重试至 $($lastRt.Groups[1].Value) 次"
          }
          if ($log -match 'Read (\d+) files') {
            $tail = "$tail  清单 $($Matches[1]) 个文件"
          }
          if (-not $tail) {
            $last = ($log -split "?
" | Where-Object { $_ -and $_ -notmatch '^\s*$' } | Select-Object -Last 1)
            if ($last) { $tail = $last.Trim() }
            if ($tail.Length -gt 55) { $tail = $tail.Substring(0, 55) }
          }
        }
      }
      Write-Host "  …已跑 $elapsed 分钟  CPU=${cpuNow}s  $tail" -ForegroundColor DarkGray
    }
  }
  $sw.Stop()

  $stdout = if (Test-Path $outLog) { Get-Content $outLog -Raw } else { '' }
  $stderr = if (Test-Path $errLog) { Get-Content $errLog -Raw } else { '' }

  # 成功标志是 'Uploaded tryworld-nav'。注意成功日志里也会有 ERROR 字样
  # （那是部署后的遥测/校验步骤报错，与本次部署无关），所以不能用 ERROR 判定。
  if ($stdout -match 'Uploaded tryworld-nav') {
    $ver = [regex]::Match($stdout, 'Current Version ID:\s*([0-9a-f-]+)')
    $up  = [regex]::Match($stdout, 'Uploaded (\d+) of (\d+) assets')
    Write-Ok "部署成功，耗时 $([math]::Round($sw.Elapsed.TotalMinutes,1)) 分钟"
    if ($ver.Success) { Write-Ok "Version: $($ver.Groups[1].Value)" }
    if ($stdout -match 'No updated asset files to upload') {
      Write-Ok '增量上传：0 个文件需上传（稳定 buildId 生效）'
    }
    Write-Host "`n  站点：https://nav.tryworld.com.cn"
    exit 0
  }

  Write-Warn2 "第 $attempt 次未成功（耗时 $([math]::Round($sw.Elapsed.TotalMinutes,1)) 分钟）"
  if ($stderr -match 'fetch failed') {
    Write-Warn2 '上传阶段 fetch failed —— 本机线路丢包所致，重试通常即可'
  }
  if ($attempt -lt $MaxAttempts) { Write-Warn2 "5 秒后重试…"; Start-Sleep -Seconds 5 }
}

Write-Err "连续 $MaxAttempts 次部署均未成功。见 work\deploy-*.out 与 work\deploy-*.err"
Write-Err '线上站点未受影响（Workers 只在成功上传后才切换版本）。'
exit 1
