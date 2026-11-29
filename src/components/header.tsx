'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  ChevronDown,
  Compass,
  LayoutGrid,
  Layers2,
  Menu,
  Newspaper,
  Scale,
  Search,
  Users,
} from 'lucide-react';
import { CommandDialog } from './command-dialog';
import { MobileNav } from './mobile-nav';
import { NavMark } from './nav-mark';
import { CategoryIcon } from './category-icon';
import { navCategories as allCategories } from '@/lib/nav';
import { SITE } from '@/lib/site';
import { useModKey } from '@/lib/use-mod-key';

/**
 * 全站页眉。
 *
 * 2026-11-29 信息架构调整：页眉只保留四个一级目的地（工具 / 帮我选 / 资讯 /
 * 社区），侧栏不再重复这些入口。工具下拉承接「全部工具、精选集合、二选一对比
 * 与全部 26 个分类」，避免页眉继续并列五个相似项。
 */

const FAVORITES_BUTTON_CLASS =
  'group inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors duration-200 hover:border-gongke-orange/50 hover:bg-foreground/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gongke-orange focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const NAV_ITEM_CLASS =
  'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-foreground/70 transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

const TOOL_MENU_LINK_CLASS =
  'flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-foreground/75 transition-colors hover:bg-foreground/5 hover:text-foreground';

export function Header() {
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const modKey = useModKey();
  const toolsRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const lastY = useRef(0);

  const openPalette = useCallback((v: boolean) => {
    setOpen(v);
    if (v) setMenuOpen(false);
  }, []);

  const openDrawer = useCallback((v: boolean) => {
    setMenuOpen(v);
    if (v) setOpen(false);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastY.current;
      if (y < 80) setHidden(false);
      else if (dy > 6 && y > 160) setHidden(true);
      else if (dy < -8) setHidden(false);
      lastY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onSearch = () => openPalette(true);
    window.addEventListener('tryworld:search', onSearch as EventListener);
    return () => window.removeEventListener('tryworld:search', onSearch as EventListener);
  }, [openPalette]);

  useEffect(() => {
    const el = headerRef.current;
    const root = document.documentElement;
    const sync = () => {
      root.style.setProperty('--site-header-h', hidden ? '0px' : `${el?.offsetHeight ?? 0}px`);
    };
    sync();
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('resize', sync);
      root.style.removeProperty('--site-header-h');
    };
  }, [hidden]);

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
      if (e.key === 'Escape') setToolsOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, openPalette]);

  useEffect(() => {
    if (!toolsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) setToolsOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [toolsOpen]);

  return (
    <>
      <header
        ref={headerRef}
        data-hidden={hidden ? 'true' : 'false'}
        className={`supports-backdrop-blur:bg-background/90 sticky top-0 z-40 w-full border-b bg-background/40 backdrop-blur-lg transition-[transform,border-color,box-shadow] duration-300 ease-out ${
          hidden ? '-translate-y-full border-transparent' : 'translate-y-0 border-foreground/5'
        }`}
      >
        <div className="relative">
          <div className="content-container">
            <div className="flex items-center justify-between py-1 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-4 lg:py-2">
              <div className="flex min-w-0 items-center">
                <Link prefetch={false} href="/" className="flex min-w-0 items-center xl:hidden">
                  <NavMark className="mr-2 h-8 w-8 shrink-0 text-gongke-orange" />
                  <div className="truncate text-xl font-bold font-display text-foreground">
                    {SITE.name}
                  </div>
                </Link>
              </div>

              <nav className="hidden items-center gap-1 text-sm lg:flex" aria-label="主导航">
                <div ref={toolsRef} className="relative">
                  <button
                    type="button"
                    data-state={toolsOpen ? 'open' : 'closed'}
                    aria-expanded={toolsOpen}
                    aria-haspopup="true"
                    onClick={() => setToolsOpen((v) => !v)}
                    data-testid="tools-nav-trigger"
                    className={`${NAV_ITEM_CLASS} group`}
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                    工具
                    <ChevronDown
                      className="h-3 w-3 transition-transform duration-200 group-data-[state=open]:rotate-180"
                      aria-hidden="true"
                    />
                  </button>

                  {toolsOpen && (
                    <div
                      aria-label="工具菜单"
                      className="absolute left-1/2 top-full z-50 mt-2 w-[min(44rem,calc(100vw-2rem))] -translate-x-1/2 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-xl"
                    >
                      <div className="grid gap-1 sm:grid-cols-3">
                        <Link
                          prefetch={false}
                          href="/tools"
                          onClick={() => setToolsOpen(false)}
                          className={TOOL_MENU_LINK_CLASS}
                        >
                          <LayoutGrid className="h-4 w-4 shrink-0 text-gongke-orange" aria-hidden="true" />
                          全部工具
                        </Link>
                        <Link
                          prefetch={false}
                          href="/collections"
                          onClick={() => setToolsOpen(false)}
                          className={TOOL_MENU_LINK_CLASS}
                        >
                          <Layers2 className="h-4 w-4 shrink-0 text-gongke-orange" aria-hidden="true" />
                          精选集合
                        </Link>
                        <Link
                          prefetch={false}
                          href="/compare"
                          onClick={() => setToolsOpen(false)}
                          className={TOOL_MENU_LINK_CLASS}
                        >
                          <Scale className="h-4 w-4 shrink-0 text-gongke-orange" aria-hidden="true" />
                          二选一对比
                        </Link>
                      </div>

                      <div className="mt-2 border-t border-foreground/[0.07] pt-2">
                        <div className="flex items-center justify-between gap-3 px-2">
                          <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            所有分类
                          </p>
                          <Link
                            prefetch={false}
                            href="/categories"
                            onClick={() => setToolsOpen(false)}
                            className="rounded-sm text-xs font-medium text-gongke-orange hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gongke-orange"
                          >
                            查看全部 →
                          </Link>
                        </div>
                        <ul className="mt-1 grid max-h-[22rem] grid-cols-3 gap-0.5 overflow-y-auto scrollbar-thin">
                          {allCategories.map((c) => (
                            <li key={c.slug}>
                              <Link
                                prefetch={false}
                                href={`/categories/${c.slug}`}
                                onClick={() => setToolsOpen(false)}
                                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground/70 transition-colors hover:bg-foreground/5 hover:text-foreground"
                              >
                                <CategoryIcon name={c.icon} className={`h-4 w-4 shrink-0 ${c.tailwind}`} />
                                <span className="truncate">{c.name}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>

                <Link prefetch={false} href="/decide" className={NAV_ITEM_CLASS} data-testid="decide-nav-link">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  帮我选
                </Link>

                <Link prefetch={false} href="/news" className={NAV_ITEM_CLASS} data-testid="news-nav-link">
                  <Newspaper className="h-4 w-4" aria-hidden="true" />
                  资讯
                </Link>

                <Link prefetch={false} href="/community" className={NAV_ITEM_CLASS} data-testid="community-nav-link">
                  <Users className="h-4 w-4" aria-hidden="true" />
                  社区
                </Link>
              </nav>

              <div className="flex items-center space-x-3 lg:justify-self-end">
                <button
                  type="button"
                  onClick={() => openPalette(true)}
                  aria-label="搜索AI工具"
                  className="flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-md text-gongke-muted transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-10 lg:w-auto lg:px-3"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden text-sm md:inline lg:hidden 2xl:inline">
                    搜索AI工具
                    <kbd className="ml-2 pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-2xs font-medium text-muted-foreground opacity-100">
                      <span className="text-xs">{modKey}</span>K
                    </kbd>
                  </span>
                </button>

                <div className="hidden lg:block">
                  <Link
                    prefetch={false}
                    href="/favorites"
                    aria-label="我的收藏"
                    title="我的收藏"
                    className={FAVORITES_BUTTON_CLASS}
                  >
                    <Bookmark className="h-4 w-4 text-gongke-orange" aria-hidden="true" />
                    <span className="hidden lg:inline">我的收藏</span>
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => openDrawer(true)}
                  aria-label="打开导航菜单"
                  className="inline-flex h-11 w-11 items-center justify-center text-foreground/80 lg:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <CommandDialog open={open} onOpenChange={openPalette} />
      <MobileNav open={menuOpen} onClose={() => openDrawer(false)} />
    </>
  );
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}
