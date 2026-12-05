/**
 * 全站标题层级扫描（构建产物级）。
 *
 * 为什么不在 `npm test` 里做全量扫描：3174 个 HTML 在 Windows 冷缓存下逐个
 * readFileSync 可能要二十多分钟（Defender 会逐个文件扫描），而这条检查本身
 * 只值几秒。默认测试只抽查关键模板（tests/app-shell.test.mjs 的「关键模板的
 * 标题层级不跳级」），完整扫描放在 CI 构建之后跑一次。
 *
 * 规则：标题层级只能逐级增加；从 h1 直接到 h3 会让读屏与文档大纲丢失一层。
 * 降级是允许的（h3 之后回到 h2 很常见），只拦「向上跳级」。
 *
 *   npm run headings:check
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(process.cwd(), 'out');
if (!existsSync(OUT)) {
  console.error('out/ 不存在——先跑 npm run build');
  process.exit(1);
}

let total = 0;
const offenders = [];

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['assets', '_next', 'fonts'].includes(entry.name)) continue;
      walk(p);
    } else if (entry.name.endsWith('.html')) {
      total += 1;
      // 构建产物里的 script 含 RSC payload，可能重复出现标签字符串；只看
      // 浏览器真正渲染的标记。
      const html = readFileSync(p, 'utf8')
        .replace(/<script\b[\s\S]*?<\/script>/gi, '')
        .replace(/<style\b[\s\S]*?<\/style>/gi, '');
      const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
      for (let i = 1; i < levels.length; i++) {
        if (levels[i] - levels[i - 1] > 1) {
          offenders.push({
            file: p.slice(OUT.length + 1).replace(/\\/g, '/'),
            jump: levels[i - 1] + '->' + levels[i],
            seq: levels.slice(0, 16).join(','),
          });
          break;
        }
      }
    }
  }
}

walk(OUT);

if (offenders.length) {
  console.error(`标题层级跳级 ${offenders.length} 页（共扫描 ${total} 页）：`);
  for (const o of offenders.slice(0, 80)) {
    console.error(`  ${o.file}  ${o.jump}  [${o.seq}]`);
  }
  if (offenders.length > 80) console.error(`  …还有 ${offenders.length - 80} 页`);
  process.exit(1);
}

console.log(`标题层级：${total} 页全部通过（无 h1→h3 跳级）`);
