import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { categoryCards, tools, toolsByCategory } from '@/lib/data';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/categories'),
    title: '所有场景',
    description:
      '试界 TryWorld 的 26 个 AI 场景：从图像、视频、写作到办公、营销、法务。按你想做的事开始，而不是按它用了什么技术开始。',
  },
  '/categories',
);

/**
 * 场景总览（2026-11-29 浅色极简版）。
 *
 * 26 个场景是一张索引，不是 26 张卡片：名字 + 一句话 + 数量，两列读完。
 */
export default function CategoriesPage() {
  const sorted = [...categoryCards]
    .map((c) => ({ ...c, count: toolsByCategory(c.slug).length }))
    .sort((a, b) => b.count - a.count);

  return (
    <div className="content-container" data-font="categories-index">
      <PageHeader
        className="pt-14 md:pt-24"
        eyebrow="Scenes · 场景"
        title="按场景找"
        description={`${sorted.length} 个场景，${tools.length} 个工具。按你想做的事开始，而不是按它用了什么技术开始。`}
      />

      <div className="mt-12 grid gap-x-12 md:grid-cols-2">
        {sorted.map((c) => (
          <Link
            key={c.slug}
            prefetch={false}
            href={`/categories/${c.slug}`}
            className="group flex items-start justify-between gap-6 border-b border-border py-4 transition-colors hover:text-gongke-accent"
          >
            <div className="min-w-0">
              <h2 className="text-[18px] font-semibold tracking-[-0.02em]">{c.name}</h2>
              {c.tagline && (
                <p className="mt-1 line-clamp-1 text-[13px] leading-relaxed text-muted-foreground">{c.tagline}</p>
              )}
            </div>
            <span className="shrink-0 pt-1 text-xs tabular-nums text-muted-foreground">{c.count}</span>
          </Link>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted-foreground">
        <span>共 {sorted.length} 个场景 · {tools.length} 个工具</span>
        <div className="flex flex-wrap items-center gap-6">
          <Link prefetch={false} href="/guides" className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-gongke-accent">
            场景指南 <span aria-hidden="true">→</span>
          </Link>
          <Link prefetch={false} href="/tools" className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-gongke-accent">
            浏览全部工具 <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
