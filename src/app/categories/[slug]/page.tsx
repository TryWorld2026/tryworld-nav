import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ToolRow, ToolRowHead } from '@/components/tool-row';
import { cardFromTool } from '@/lib/card-server';
import { categories, categoryBySlug, categoryCards, SITE, toolsByCategory } from '@/lib/data';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

const PREVIEW = 40;

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = categoryBySlug.get(slug);
  if (!category) return { title: '分类未找到' };
  return withOg(
    {
      ...canonical(`/categories/${slug}`),
      title: { absolute: `${category.name} - ${SITE.name}` },
      description: `浏览 ${category.name} 分类下的 AI 工具与智能体。`,
    },
    `/categories/${slug}`,
  );
}

/**
 * 场景详情（2026-11-29 浅色极简版）。
 *
 * 场景页只回答两件事：这个场景是什么，里面有哪些工具。前 40 条直接列出，
 * 其余交给 `/tools?cat=` —— 那里有搜索、价格与平台筛选，还能把条件写进 URL。
 * 不在这一页做第二套筛选器。
 */
export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = categoryBySlug.get(slug);
  if (!category) notFound();

  const list = toolsByCategory(slug);
  const card = categoryCards.find((c) => c.slug === slug);
  const shown = list.slice(0, PREVIEW);

  return (
    <div className="content-container" data-font={`cat-${slug}`}>
      <nav aria-label="面包屑" className="flex items-center gap-2 pt-7 text-[12.5px] text-muted-foreground">
        <Link prefetch={false} href="/tools" className="transition-colors hover:text-foreground">
          工具
        </Link>
        <span aria-hidden="true" className="text-border">/</span>
        <Link prefetch={false} href="/categories" className="transition-colors hover:text-foreground">
          场景
        </Link>
        <span aria-hidden="true" className="text-border">/</span>
        <span aria-current="page">{category.name}</span>
      </nav>

      <header className="pt-7">
        <span className="block text-[12px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
          Scene · 场景
        </span>
        <h1 className="mt-3 text-[clamp(40px,5vw,64px)] font-semibold leading-[1.06] tracking-[-0.04em]">
          {category.name}
        </h1>
        {card?.tagline && (
          <p className="mt-3 max-w-[42em] text-[17px] leading-[1.7] text-foreground/70">{card.tagline}</p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted-foreground">
          <span>
            <b className="font-medium text-foreground">{list.length}</b> 个工具
          </span>
          <Link
            prefetch={false}
            href={`/tools?cat=${category.slug}`}
            className="inline-flex items-center gap-1.5 text-foreground transition-colors hover:text-gongke-accent"
          >
            在工具目录中筛选 <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <div className="mt-10 border-t border-border">
        {/* h1 是场景名，下面是每行工具的 h3；中间补一个不占位的 h2，
            避免标题层级从 1 直接跳到 3。 */}
        <h2 className="sr-only">工具列表</h2>
        <ToolRowHead />
        {shown.map((t) => (
          <ToolRow key={t.slug} tool={cardFromTool(t)} />
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted-foreground">
        <span>
          显示 {shown.length} / {list.length}
        </span>
        <Link
          prefetch={false}
          href={`/tools?cat=${category.slug}`}
          className="inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-gongke-accent"
        >
          在工具目录中查看全部 <span aria-hidden="true">→</span>
        </Link>
      </div>

      <section className="mt-16 border-t border-border pt-8">
        <h2 className="text-[13px] font-medium tracking-[0.04em] text-muted-foreground">其他场景</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories
            .filter((c) => c.slug !== slug)
            .map((c) => (
              <Link
                key={c.slug}
                prefetch={false}
                href={`/categories/${c.slug}`}
                className="inline-flex h-10 items-center rounded-full px-3.5 text-[13px] text-foreground/75 ring-1 ring-inset ring-border transition-colors hover:bg-muted hover:text-foreground"
              >
                {c.name}
              </Link>
            ))}
        </div>
      </section>
    </div>
  );
}
