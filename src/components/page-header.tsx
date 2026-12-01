/**
 * 全站页面头（2026-12-01 收口）。
 *
 * 2026-11-29 的浅色改版给 `/tools`、`/categories`、`/decide`、`/free-tokens`
 * 各写了一份 84px 刊头，而 `/favorites`、`/stack`、`/compare`、`/collections`
 * 继续用这份 36px/750 的旧组件。同一站点里“页面标题”从 36 到 128 有六档，
 * 读者会以为旧页面是另一个产品。
 *
 * 现在只留两档：
 *   - `standard`：48→84px，用于六个一级频道（工具/场景/怎么选/羊毛等）。
 *   - `compact`：36→52px，用于收藏、工具栈、对比、集合、关于、隐私。
 *
 * 不再有橙色眉标、不再有底部分隔线。眉标统一 12px 灰字 + 0.1em 字距，
 * 与首页的 `SELECTED · 本期选择` 同一规格；编号（01/02/03）已全部移除 ——
 * 它在首页表示页内节序、在频道页表示导航序、在社区表示第三种顺序，读者
 * 无法解码，而且 12px 的浅灰数字对比度只有 1.78:1。
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  children,
  size = 'standard',
  className,
  titleClassName,
}: {
  /** 标题上方的小标签，与首页栏目标签同一规格。 */
  eyebrow?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
  /** `standard` = 一级频道；`compact` = 收藏/对比/集合/关于等工具页。 */
  size?: 'standard' | 'compact';
  className?: string;
  /** 个别中途不能拆的标题（如「工具栈」）用 `break-keep` 把中文词锁住。 */
  titleClassName?: string;
}) {
  const titleClass =
    size === 'compact'
      ? 'text-[clamp(36px,4.4vw,52px)] leading-[1.08] tracking-[-0.03em]'
      : 'text-[clamp(48px,6.2vw,84px)] leading-[1.04] tracking-[-0.04em]';

  return (
    <header className={className}>
      <div className="4xl:grid 4xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] 4xl:items-end 4xl:gap-16">
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[12px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              {eyebrow}
            </p>
          )}
          <h1 className={`mt-3 font-semibold text-foreground ${titleClass} ${titleClassName ?? ''}`}>{title}</h1>
        </div>
        {description && (
          <p
            className={`mt-4 max-w-[42em] text-balance leading-[1.7] text-foreground/70 4xl:mt-0 ${
              size === 'compact' ? 'text-[16px]' : 'text-[17px]'
            }`}
          >
            {description}
          </p>
        )}
      </div>
      {children}
    </header>
  );
}
