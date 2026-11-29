'use client';

import { Search } from 'lucide-react';
import { useModKey } from '@/lib/use-mod-key';

/**
 * 首页首屏的搜索入口（2026-11-29 浅色极简版）。
 *
 * 它仍然是**长得像输入框的按钮**：全站只有一份搜索状态（`CommandDialog`，
 * 由页眉持有），点击派发 `tryworld:search` 交给页眉打开面板。这里放真
 * `<input>` 会造出第二套 query、两个结果列表、两份键盘处理。
 *
 * 无障碍：`<button type="button">` + `aria-label`，键盘可达。不能加
 * `role="combobox"` —— 那是给真输入框的语义。
 */
export function HeroSearch({ className = '' }: { className?: string }) {
  const modKey = useModKey();

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent('tryworld:search'))}
      aria-label="打开搜索面板，搜索 AI 工具"
      data-testid="hero-search"
      className={`group flex h-[58px] w-full items-center gap-3 rounded-full bg-muted px-5 pr-3 text-left transition-colors hover:bg-[#f0f0ed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-4 ${className}`}
    >
      <Search className="h-[18px] w-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-base text-muted-foreground">
        搜工具、场景，或直接说你想做什么
      </span>
      <kbd className="hidden shrink-0 rounded-md border border-border bg-background px-2 py-1 font-mono text-[11px] text-muted-foreground sm:block">
        {modKey} K
      </kbd>
    </button>
  );
}
