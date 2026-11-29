'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { CategoryIcon } from './category-icon';
import type { FacetPanelProps } from './facet-rail';
import { cn, rgb } from '@/lib/utils';

type MenuKey = 'cats' | 'tags' | 'price' | 'plats';

const TRIGGER_BASE =
  'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const OPTION_BASE =
  'flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-xs leading-none transition-colors';

/**
 * 目录页桌面筛选条。
 *
 * 筛选从「常驻左栏」改成顶部四个下拉：不占正文宽度、不增加页面高度，也没有
 * 内层滚动。四个面板同一时间只开一个，选项点击后保持打开便于连续多选；价格
 * 是单选，选完即关。
 */
export function FilterMenus({
  categories,
  tags,
  catCounts,
  tagCounts,
  priceOptions,
  platformOptions,
  selected,
  onToggleCategory,
  onToggleTag,
  onTogglePrice,
  onTogglePlatform,
  activeCount,
  canClear,
  onClear,
}: FacetPanelProps & {
  activeCount: number;
  canClear: boolean;
  onClear: () => void;
}) {
  const [open, setOpen] = useState<MenuKey | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const priceLabel = priceOptions.find((o) => o.value === selected.price)?.label;

  const triggerClass = (key: MenuKey, active: boolean) =>
    cn(
      TRIGGER_BASE,
      active
        ? 'border-gongke-orange/45 bg-orange/10 text-gongke-orange'
        : 'border-border bg-background text-foreground/75 hover:border-foreground/25 hover:text-foreground',
      open === key && 'border-gongke-orange/60',
    );

  const optionClass = (active: boolean, zero = false) =>
    cn(
      OPTION_BASE,
      active
        ? 'bg-orange/10 font-medium text-gongke-orange'
        : 'text-foreground/75 hover:bg-foreground/5 hover:text-foreground',
      zero && 'text-muted-foreground',
    );

  return (
    <div ref={rootRef} className="hidden flex-wrap items-center gap-2 lg:flex" aria-label="筛选工具">
      <div className="relative">
        <button
          type="button"
          data-testid="filter-menu-cats"
          aria-expanded={open === 'cats'}
          aria-haspopup="true"
          aria-controls="filter-menu-cats-panel"
          onClick={() => setOpen((v) => (v === 'cats' ? null : 'cats'))}
          className={triggerClass('cats', selected.cats.length > 0)}
        >
          分类
          {selected.cats.length > 0 && <span className="tabular-nums">{selected.cats.length}</span>}
          <ChevronDown className={cn('h-3 w-3 transition-transform', open === 'cats' && 'rotate-180')} aria-hidden="true" />
        </button>
        {open === 'cats' && (
          <div
            id="filter-menu-cats-panel"
            aria-label="按分类筛选"
            className="absolute left-0 top-full z-50 mt-2 w-[30rem] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl"
          >
            <div className="grid grid-cols-3 gap-0.5">
              {categories.map((c) => {
                const on = selected.cats.includes(c.slug);
                const n = catCounts.get(c.slug) ?? 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onToggleCategory(c.slug)}
                    aria-pressed={on}
                    className={optionClass(on, n === 0)}
                  >
                    <span className="shrink-0" style={on ? { color: rgb(c.color) } : undefined}>
                      <CategoryIcon name={c.icon} className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{c.name}</span>
                    <span className="shrink-0 tabular-nums text-2xs text-muted-foreground">{n}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {tags.length > 0 && (
        <div className="relative">
          <button
            type="button"
            data-testid="filter-menu-tags"
            aria-expanded={open === 'tags'}
            aria-haspopup="true"
            aria-controls="filter-menu-tags-panel"
            onClick={() => setOpen((v) => (v === 'tags' ? null : 'tags'))}
            className={triggerClass('tags', selected.tags.length > 0)}
          >
            标签
            {selected.tags.length > 0 && <span className="tabular-nums">{selected.tags.length}</span>}
            <ChevronDown className={cn('h-3 w-3 transition-transform', open === 'tags' && 'rotate-180')} aria-hidden="true" />
          </button>
          {open === 'tags' && (
            <div
              id="filter-menu-tags-panel"
              aria-label="按标签筛选"
              className="absolute left-0 top-full z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl"
            >
              <div className="grid grid-cols-2 gap-0.5">
                {tags.map((t) => {
                  const on = selected.tags.includes(t.name);
                  const n = tagCounts.get(t.name) ?? 0;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onToggleTag(t.name)}
                      aria-pressed={on}
                      className={optionClass(on, n === 0)}
                    >
                      <span className="min-w-0 flex-1 truncate">{t.name}</span>
                      <span className="shrink-0 tabular-nums text-2xs text-muted-foreground">{n}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="relative">
        <button
          type="button"
          data-testid="filter-menu-price"
          aria-expanded={open === 'price'}
          aria-haspopup="true"
          aria-controls="filter-menu-price-panel"
          onClick={() => setOpen((v) => (v === 'price' ? null : 'price'))}
          className={triggerClass('price', Boolean(selected.price))}
        >
          {priceLabel ? `价格：${priceLabel}` : '价格'}
          <ChevronDown className={cn('h-3 w-3 transition-transform', open === 'price' && 'rotate-180')} aria-hidden="true" />
        </button>
        {open === 'price' && (
          <div
            id="filter-menu-price-panel"
            aria-label="按价格筛选"
            className="absolute left-0 top-full z-50 mt-2 w-[15rem] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl"
          >
            <div className="space-y-0.5">
              {priceOptions.map((o) => {
                const on = selected.price === o.value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => {
                      onTogglePrice(o.value);
                      setOpen(null);
                    }}
                    aria-pressed={on}
                    className={optionClass(on, o.count === 0)}
                  >
                    <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', on ? 'bg-gongke-orange' : 'bg-foreground/25')} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{o.label}</span>
                    <span className="shrink-0 tabular-nums text-2xs text-muted-foreground">{o.count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {platformOptions.length > 0 && (
        <div className="relative">
          <button
            type="button"
            data-testid="filter-menu-plats"
            aria-expanded={open === 'plats'}
            aria-haspopup="true"
            aria-controls="filter-menu-plats-panel"
            onClick={() => setOpen((v) => (v === 'plats' ? null : 'plats'))}
            className={triggerClass('plats', selected.platforms.length > 0)}
          >
            平台
            {selected.platforms.length > 0 && <span className="tabular-nums">{selected.platforms.length}</span>}
            <ChevronDown className={cn('h-3 w-3 transition-transform', open === 'plats' && 'rotate-180')} aria-hidden="true" />
          </button>
          {open === 'plats' && (
            <div
              id="filter-menu-plats-panel"
              aria-label="按平台筛选"
              className="absolute left-0 top-full z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-xl"
            >
              <div className="grid grid-cols-2 gap-0.5">
                {platformOptions.map((o) => {
                  const on = selected.platforms.includes(o.name);
                  return (
                    <button
                      key={o.name}
                      type="button"
                      onClick={() => onTogglePlatform(o.name)}
                      aria-pressed={on}
                      className={optionClass(on, o.count === 0)}
                    >
                      <span className="min-w-0 flex-1 truncate">{o.name}</span>
                      <span className="shrink-0 tabular-nums text-2xs text-muted-foreground">{o.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {canClear && (
        <button
          type="button"
          onClick={() => {
            onClear();
            setOpen(null);
          }}
          className="inline-flex h-9 items-center rounded-full px-2.5 text-xs text-gongke-orange transition-colors hover:underline"
        >
          清除 {activeCount} 项
        </button>
      )}
    </div>
  );
}
