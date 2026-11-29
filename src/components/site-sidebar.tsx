import Link from 'next/link';
import { ChevronRight, Layers2 } from 'lucide-react';
import { CategoryIcon } from './category-icon';
import { NavMark } from './nav-mark';
import { navFeatured as featured, navHotCategories as hotCategories } from '@/lib/nav';
import { SITE } from '@/lib/site';
import { cn } from '@/lib/utils';

/**
 * The origin's fixed sidebar, transcribed from its markup.
 *
 * The origin hardcodes this whole panel in the component — the rows are not
 * derived from the category payload — so the replica does the same rather than
 * trying to make `categories.json` drive it. What the payload still supplies is
 * the icon glyph and the base label/tone for each row, which keeps the two in
 * step for the 11 of 18 rows where the origin agrees with it.
 *
 * The order below is the origin's own, which is NOT `categories.json`'s
 * `order`: the origin swaps `ai-data-analysis` and `ai-search-engine` relative
 * to it. That is reproduced rather than corrected.
 *
 * Every place the origin's hardcoded value disagrees with the payload is listed
 * in SIDEBAR_PRESENTATION instead of being silently applied, so the divergence
 * is reviewable in one place:
 *
 *   label  ai-writing                 AI写作      -> AI文章写作
 *   label  ai-coding                  AI代码编程  -> AI编程代码
 *
 * 2026-10-17：原站还给 `ai-ppt` / `ai-content-detection` / `ai-recruiting-tools`
 * 各指定了一个紫系色（violet-500 / purple-500 / violet-600）。试界品牌无紫，
 * 那三条覆盖已整体删除，这三行改回由 `categories.json` 驱动 —— 数据侧现在给出
 * teal-700 / red-700 / green-700。
 *
 * 同一天，剩下 5 条**纯色**覆盖（ai-agents rose-500 / ai-coding slate-500 /
 * ai-browser yellow-500 / ai-mindmap-whiteboard blue-500 / ai-prompt-tools
 * emerald-500 / ai-lawer-tools yellow-500）也一并删除，理由同样是「对不上」：
 * 侧栏的「AI浏览器」是黄的、分类页却是青的，「AI法律助手」在侧栏与分类页之间
 * 还差一档（yellow-500 vs yellow-400）。更要命的是这 5 条覆盖里有 3 条撞色
 * （yellow-500 出现 3 次、blue-500 与 emerald-500 各 2 次），而 `categories.json`
 * 现在是 26 个互不重复的色相。删完之后 18 行侧栏色相全唯一，且每一行都和它
 * 对应的分类页、工具卡圆点同色。
 *
 * 覆盖表因此只剩**标签**：原站确实另起了名字，且这不影响任何颜色一致性。
 *
 * The 18 icon names match the payload exactly, so those stay data-driven.
 */

/** The origin's sidebar order. Icons, labels and tones are joined in by slug. */
const SIDEBAR_SLUGS = [
  'ai-agents',
  'ai-chatbots',
  'ai-writing',
  'ai-image-design',
  'ai-video-animation',
  'ai-audio-music',
  'ai-coding',
  'ai-data-analysis',
  'ai-search-engine',
  'ai-ppt',
  'ai-browser',
  'ai-mindmap-whiteboard',
  'ai-content-detection',
  'ai-academic-tools',
  'ai-cloud-platforms',
  'ai-prompt-tools',
  'ai-recruiting-tools',
  'ai-lawer-tools',
] as const;

/** Rows where the origin's hardcoded label beats the payload's. */
const SIDEBAR_PRESENTATION: Record<string, { name?: string; tailwind?: string }> = {
  'ai-writing': { name: 'AI文章写作' },
  'ai-coding': { name: 'AI编程代码' },
};

/**
 * The origin labels the sixth 常用推荐 entry "Seko"; `featured.json` carries
 * "Seko AI". One entry, so it is patched here rather than in the data file.
 */
const FEATURED_LABELS: Record<string, string> = { 'seko-ai': 'Seko' };

/**
 * The origin's own classes. Both navs use the same anchor; the category one
 * simply omits `target`/`rel`, which only make sense for off-site links.
 */
const NAV_CLASS =
  'flex items-center py-2 hover:bg-foreground/5 rounded-md px-2 transition-colors';
const LABEL_CLASS = 'text-sm text-foreground/80';
const HEADING_CLASS = 'text-sm font-semibold text-gongke-muted mb-4 flex items-center';

export function SiteSidebar() {
  const rows = SIDEBAR_SLUGS.map((slug) => {
    const c = hotCategories.find((x) => x.slug === slug);
    if (!c) return null;
    const override = SIDEBAR_PRESENTATION[slug];
    return {
      slug,
      name: override?.name ?? c.name,
      icon: c.icon,
      // Every row now takes its tone from the payload — see the note above on
      // why the origin's five colour overrides were removed. The `text-` prefix
      // is in the data already, so it is used verbatim.
      tailwind: override?.tailwind ?? c.tailwind,
    };
  }).filter((r): r is NonNullable<typeof r> => r !== null).slice(0, 8);

  return (
    <aside
      className={cn(
        'scrollbar-none hover:scrollbar-thin scrollbar-track-transparent',
        'w-48 border-r border-foreground/[0.07] h-screen p-4 bg-card',
        'hidden xl:block fixed left-0 top-0 bottom-0 overflow-y-auto',
      )}
    >
      {/* The origin pins the brand over the scroll area so the two nav groups
          slide under it. Its width is `calc(14rem-56px)` while the panel is
          `w-48` (12rem) — the calc is a leftover from a wider panel and is kept
          as-is rather than corrected. */}
      <div className="fixed top-0 left-0 w-[calc(14rem-56px)] bg-card p-4 z-10">
        {/* This points at the site root; the replica's home is
            its own root, which is the same destination within this app. The
            origin writes a bare <a>; a <Link prefetch={false}> renders identical markup but lets
            Next prefetch and keeps the build's link rule satisfied. */}
        <Link prefetch={false} className="flex items-center" href="/">
          {/* 导航站子品牌标志（罗盘）—— 母品牌 tw 主标已用在作者个人网站，
              这里按品牌规范《标志与子品牌》另立独立图形。方形 viewBox，
              不再需要 `h-auto`；`mr-2` 是规范要求的「一笔宽度」空白。 */}
          <NavMark className="mr-2 h-8 w-8 text-gongke-orange" />
          <div className="text-xl text-foreground font-bold font-display">{SITE.name}</div>
        </Link>
      </div>

      <div className="mt-16">
        <div className="mb-8">
          <h2 className={HEADING_CLASS}>常用推荐</h2>
          <nav className="space-y-1">
            {featured.map((t) => (
              <Link prefetch={false}
                key={t.name}
                href={t.href}
                // The origin sends these to affiliate redirects in a new tab
                // (`target="_blank" rel="nofollow"`). `data.ts` rewrites the href
                // to the replica's own /tools/{slug} when the product is in the
                // catalog, so opening a new tab for it would be wrong; only the
                // genuinely off-site fallbacks keep the origin's attributes.
                {...(t.href.startsWith('http')
                  ? { target: '_blank', rel: 'nofollow' as const }
                  : {})}
                className={NAV_CLASS}
              >
                <div className="w-5 h-5 relative mr-3 flex-shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={t.name}
                    loading="lazy"
                    width={20}
                    height={20}
                    decoding="async"
                    className="object-contain rounded"
                    src={t.icon}
                  />
                </div>
                <span className={LABEL_CLASS}>{FEATURED_LABELS[t.slug] ?? t.name}</span>
              </Link>
            ))}
          </nav>
        </div>

        <div className="mb-8">
          <h2 className={HEADING_CLASS}>
            <Layers2 className="w-4 h-4 mr-2" aria-hidden="true" />
            常用分类
          </h2>
          <nav className="space-y-1">
            {rows.map((c) => (
              <Link prefetch={false} key={c.slug} href={`/categories/${c.slug}`} className={NAV_CLASS}>
                <div className="w-5 h-5 relative mr-3 flex-shrink-0">
                  <CategoryIcon name={c.icon} className={`w-5 h-5 ${c.tailwind}`} />
                </div>
                <span className={LABEL_CLASS}>{c.name}</span>
              </Link>
            ))}
            {/* 侧栏只承担上下文捷径：这里固定展示前 8 个分类，其余分类
                从页眉「工具」下拉进入。避免 18 行分类把侧栏变成第二套目录，
                也让正文前的焦点目标从 31 个降到 15 个。 */}
            <Link prefetch={false}
              href="/categories"
              className={`${NAV_CLASS} text-gongke-accent`}
              data-testid="sidebar-all-categories"
            >
              <div className="w-5 h-5 relative mr-3 flex-shrink-0 flex items-center justify-center">
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </div>
              <span className="text-sm font-medium">全部 26 个分类</span>
            </Link>
          </nav>
        </div>

      </div>
    </aside>
  );
}