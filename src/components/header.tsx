'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';
import { CommandDialog } from './command-dialog';
import { NavMark } from './nav-mark';
import { SITE } from '@/lib/site';
import { navCounts } from '@/lib/nav';
import { useBodyScrollLock } from '@/lib/use-body-scroll-lock';

/**
 * 全站页眉（2026-11-29 浅色极简版）。
 *
 * 只保留一条 68px 的白色导航：标志、六个一级目的地、搜索、收藏。
 * 不再有分类下拉、不再有常驻侧栏 —— 26 个场景交给首页的「按场景找」
 * 与 `/categories`，页眉只回答「这是哪、我能去哪」。
 */

const MOBILE_LINK_CLASS =
  'flex items-baseline justify-between border-b border-border py-4 text-2xl font-medium tracking-tight';

const NAV = [
  { href: '/tools', label: '工具' },
  { href: '/categories', label: '场景' },
  { href: '/decide', label: '怎么选', testId: 'decide-nav-link' },
  { href: '/news', label: '资讯', testId: 'news-nav-link' },
  { href: '/free-tokens', label: '羊毛' },
  { href: '/community', label: '社区', testId: 'community-nav-link' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const menuCloseRef = useRef<HTMLButtonElement>(null);

  // 菜单是全屏模态：打开时锁背景滚动、焦点移入、Tab 不逃出面板。
  useBodyScrollLock(menuOpen);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const mobileClass = (href: string) =>
    `${MOBILE_LINK_CLASS} ${isActive(href) ? 'text-gongke-accent' : 'text-foreground'}`;

  const openPalette = useCallback((v: boolean) => {
    setOpen(v);
    if (v) setMenuOpen(false);
  }, []);

  useEffect(() => {
    const onSearch = () => openPalette(true);
    window.addEventListener('tryworld:search', onSearch as EventListener);
    return () => window.removeEventListener('tryworld:search', onSearch as EventListener);
  }, [openPalette]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        openPalette(!open);
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault();
        openPalette(true);
      }
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, openPalette]);

  // 路由变化（含浏览器前进/后退）一律收起菜单，避免它跨页残留。
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // 视口变宽到 md 时菜单被 CSS 隐藏；如果只靠 CSS，状态与滚动锁都会留下，
  // 页面会莫名其妙滚不动。这里主动关闭，和筛选抽屉的边界处理保持一致。
  useEffect(() => {
    if (!menuOpen) return;
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => {
      if (mq.matches) setMenuOpen(false);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [menuOpen]);

  // 焦点：打开时移到关闭按钮，关闭时还给触发按钮。
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.activeElement as HTMLElement | null;
    const id = window.setTimeout(() => menuCloseRef.current?.focus(), 0);
    return () => {
      window.clearTimeout(id);
      if (prev && document.contains(prev)) prev.focus();
    };
  }, [menuOpen]);

  const trapMenuFocus = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const panel = menuPanelRef.current;
    if (!panel) return;
    const focusable = panel.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])',
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (!e.shiftKey && (active === last || !panel.contains(active))) {
      e.preventDefault();
      first.focus();
    } else if (e.shiftKey && (active === first || !panel.contains(active))) {
      e.preventDefault();
      last.focus();
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl backdrop-saturate-150">
        <div className="content-container">
          <div className="flex h-[68px] items-center gap-10">
            <Link
              prefetch={false}
              href="/"
              className="flex shrink-0 items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
            >
              <NavMark className="h-[22px] w-[22px]" />
              {SITE.name}
            </Link>

            <nav className="hidden items-center gap-8 md:flex" aria-label="主导航">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  prefetch={false}
                  href={item.href}
                  data-testid={item.testId}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={`relative py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 ${
                    isActive(item.href)
                      ? 'text-foreground after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-gongke-orange'
                      : 'text-foreground/70 hover:text-foreground'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-1">
              <Link
                prefetch={false}
                href="/favorites"
                aria-label="我的收藏"
                className="hidden h-9 items-center rounded-full px-3 text-sm text-foreground/70 transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
              >
                收藏
              </Link>
              <button
                type="button"
                onClick={() => openPalette(true)}
                aria-label="搜索 AI 工具"
                aria-keyshortcuts="Meta+K Control+K"
                className="grid h-11 w-11 place-items-center rounded-full md:h-9 md:w-9 text-foreground/70 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Search className="h-[17px] w-[17px]" aria-hidden="true" />
              </button>
              <button
                ref={menuTriggerRef}
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="打开导航菜单"
                aria-haspopup="dialog"
                aria-expanded={menuOpen}
                aria-controls="mobile-nav-panel"
                className="grid h-11 w-11 place-items-center rounded-full md:h-9 md:w-9 text-foreground/70 transition-colors hover:bg-muted hover:text-foreground md:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <CommandDialog open={open} onOpenChange={openPalette} />

      {menuOpen && (
        <div
          ref={menuPanelRef}
          id="mobile-nav-panel"
          role="dialog"
          aria-modal="true"
          aria-label="导航菜单"
          onKeyDown={trapMenuFocus}
          className="fixed inset-0 z-50 flex flex-col bg-background md:hidden"
        >
          <div className="content-container flex h-[68px] shrink-0 items-center justify-between">
            <Link prefetch={false} href="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 text-[15px] font-semibold">
              <NavMark className="h-[22px] w-[22px]" />
              {SITE.name}
            </Link>
            <button
              ref={menuCloseRef}
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="关闭导航菜单"
              className="grid h-11 w-11 place-items-center rounded-full md:h-9 md:w-9 text-foreground/70 hover:bg-muted"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <nav className="content-container flex-1 overflow-y-auto pt-6" aria-label="移动导航">
            <Link prefetch={false} href="/tools" onClick={() => setMenuOpen(false)} aria-current={isActive('/tools') ? 'page' : undefined} className={mobileClass('/tools')}>
              工具<span className="text-sm text-muted-foreground">{navCounts.tools}</span>
            </Link>
            <Link prefetch={false} href="/categories" onClick={() => setMenuOpen(false)} aria-current={isActive('/categories') ? 'page' : undefined} className={mobileClass('/categories')}>
              场景<span className="text-sm text-muted-foreground">{navCounts.categories}</span>
            </Link>
            <Link prefetch={false} href="/decide" onClick={() => setMenuOpen(false)} aria-current={isActive('/decide') ? 'page' : undefined} className={mobileClass('/decide')}>
              怎么选<span className="text-sm text-muted-foreground">{navCounts.verdicts}</span>
            </Link>
            <Link prefetch={false} href="/news" onClick={() => setMenuOpen(false)} aria-current={isActive('/news') ? 'page' : undefined} className={mobileClass('/news')}>
              资讯
            </Link>
            <Link prefetch={false} href="/free-tokens" onClick={() => setMenuOpen(false)} aria-current={isActive('/free-tokens') ? 'page' : undefined} className={mobileClass('/free-tokens')}>
              羊毛
            </Link>
            <Link prefetch={false} href="/community" onClick={() => setMenuOpen(false)} aria-current={isActive('/community') ? 'page' : undefined} className={mobileClass('/community')}>
              社区
            </Link>
            <Link prefetch={false} href="/favorites" onClick={() => setMenuOpen(false)} aria-current={isActive('/favorites') ? 'page' : undefined} className={mobileClass('/favorites')}>
              收藏
            </Link>
            <button
              type="button"
              onClick={() => openPalette(true)}
              className="mt-8 flex h-12 w-full items-center gap-3 rounded-full bg-muted px-5 text-left text-sm text-muted-foreground"
            >
              <Search className="h-[17px] w-[17px]" aria-hidden="true" />
              搜工具、场景，或直接说你想做什么
            </button>
          </nav>
        </div>
      )}
    </>
  );
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}
