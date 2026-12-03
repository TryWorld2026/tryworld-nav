import Link from 'next/link';
import { NavMark } from './nav-mark';
import { SITE } from '@/lib/site';

/**
 * 全站页脚（2026-11-29 浅色极简版）。
 *
 * 只保留三样东西：标志、一行导航、版权。友情链接留在首页末尾，
 * 那里是它唯一有上下文的位置。
 */
export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border py-12">
      <div className="content-container">
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-start">
          <Link
            prefetch={false}
            href="/"
            className="inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.01em] text-foreground"
          >
            <NavMark className="h-[22px] w-[22px]" />
            {SITE.name}
          </Link>

          <nav className="flex flex-wrap gap-x-7 gap-y-3 text-[13px] text-foreground/60" aria-label="页脚导航">
            <Link prefetch={false} href="/tools" className="transition-colors hover:text-foreground">
              工具索引
            </Link>
            <Link prefetch={false} href="/categories" className="transition-colors hover:text-foreground">
              按场景
            </Link>
            <Link prefetch={false} href="/decide" className="transition-colors hover:text-foreground">
              怎么选
            </Link>
            <Link prefetch={false} href="/news" data-testid="news-footer-link" className="transition-colors hover:text-foreground">
              资讯
            </Link>
            <Link prefetch={false} href="/free-tokens" className="transition-colors hover:text-foreground">
              羊毛
            </Link>
            <Link prefetch={false} href="/community" data-testid="community-footer-link" className="transition-colors hover:text-foreground">
              社区
            </Link>
            <Link prefetch={false} href="/collections" className="transition-colors hover:text-foreground">
              精选集合
            </Link>
            <Link prefetch={false} href="/guides" className="transition-colors hover:text-foreground">
              指南
            </Link>
            <Link prefetch={false} href="/favorites" className="transition-colors hover:text-foreground">
              收藏
            </Link>
            <Link prefetch={false} href="/about" className="transition-colors hover:text-foreground">
              关于
            </Link>
            <Link prefetch={false} href="/privacy-policy" className="transition-colors hover:text-foreground">
              隐私
            </Link>
          </nav>
        </div>

        <div className="mt-9 flex flex-col justify-between gap-2 text-[12px] text-foreground/60 sm:flex-row">
          <span>© 2026 {SITE.name}</span>
          <span>尝试，即世界。Explore by trying.</span>
        </div>
      </div>
    </footer>
  );
}
