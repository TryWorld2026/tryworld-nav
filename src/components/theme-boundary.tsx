'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * 迁移期的主题开关（2026-11-29）。
 *
 * 浅色极简版正在逐页替换旧的深色能量风：已迁移的路由列在 `LIGHT_ROUTES`，
 * 其余页面继续用默认深色 token。这样 2081 个工具页可以分几批换，而不是
 * 一次全站翻车。
 *
 * 首屏防闪：`layout.tsx` 的 `<body>` 第一个子元素是一段同步脚本，在浏览器
 * 绘制前就把 `data-theme` 写到 `<html>` 上；这个组件只负责**客户端路由切换**
 * 时同步（从 `/` 点进 `/tools` 时属性要立刻变回 dark）。
 *
 * 全部页面迁移完成后删掉这个文件、那段脚本和 `globals.css` 里的
 * `[data-theme='light']` 分支，把浅色值写回 `:root`。
 */
export const LIGHT_ROUTES = ["/","/tools","/categories","/decide","/news","/community","/favorites","/about","/collections","/compare","/privacy-policy","/terms-conditions","/stack","/offline"];

function themeFor(pathname: string): 'light' | 'dark' {
  const p = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  if (LIGHT_ROUTES.includes(p)) return 'light';
  if (["/tools/","/categories/","/collections/","/compare/","/news/"].some((prefix) => p.startsWith(prefix))) return 'light';
  return 'dark';
}

export function ThemeBoundary() {
  const pathname = usePathname();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeFor(pathname ?? '/'));
  }, [pathname]);

  return null;
}
