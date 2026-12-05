import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/guides'),
    title: '场景指南',
    description:
      '按一条真实工作流组织的 AI 工具指南：先看每一步做什么，再看这一步该用哪个工具、哪里最容易翻车。',
  },
  '/guides',
);

const GUIDES = [
  {
    href: '/guides/short-drama',
    no: '01',
    title: '短剧从剧本到成片',
    desc: '面向 1–3 人小团队的竖屏短剧流程：剧本、角色、分镜、镜头生成、配音口型、剪辑出海。',
    meta: '5 个环节 · 约 12 分钟读完',
  },
  {
    href: '/guides/paper',
    no: '02',
    title: '论文从选题到投稿',
    desc: '把 AI 用在论文的正确环节：检索、精读、写作、图表、查重与投稿，以及每一步的边界。',
    meta: '5 个环节 · 约 12 分钟读完',
  },
  {
    href: '/guides/ecommerce',
    no: '03',
    title: '电商主图与详情页',
    desc: '从一张实拍到能上架：抠图、场景图、模特图、详情页排版、主图视频与多平台尺寸。',
    meta: '5 个环节 · 约 10 分钟读完',
  },
  {
    href: '/guides/solo',
    no: '04',
    title: '一个人公司的最小工具栈',
    desc: '验证方向、做 MVP、内容获客、收款与交付、自动化与客服：每个环节只留最少的那一件。',
    meta: '5 个环节 · 约 10 分钟读完',
  },
] as const;

export default function GuidesPage() {
  return (
    <div className="pb-16" data-font="guides-index">
      <section className="border-b border-border" aria-labelledby="guides-heading">
        <div className="content-container py-16 md:py-24">
          <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <span className="h-[5px] w-[5px] rounded-full bg-gongke-orange" aria-hidden="true" />
            试界 TryWorld · 场景指南
          </p>
          <h1
            id="guides-heading"
            className="mt-5 max-w-[18em] text-[clamp(40px,6vw,76px)] font-semibold leading-[1.05] tracking-[-0.04em] text-foreground"
          >
            按工作流找工具，而不是按名字。
          </h1>
          <p className="mt-6 max-w-[36em] text-[17px] leading-[1.75] text-foreground/70">
            一条指南只回答一件事：把一件事从开始做到能交付，中间有哪几步、每一步用什么、哪里最容易翻车。
            工具会换，工序不会。
          </p>
        </div>
      </section>

      <section className="content-container py-12 md:py-16" aria-labelledby="guide-list-heading">
        <h2 id="guide-list-heading" className="sr-only">
          全部指南
        </h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {GUIDES.map((g) => (
            <li key={g.href}>
              <Link
                prefetch={false}
                href={g.href}
                className="group flex h-full flex-col justify-between rounded-xl border border-border p-6 transition-colors hover:border-foreground/30"
              >
                <div>
                  <span className="font-mono text-2xs text-muted-foreground">{g.no}</span>
                  <h3 className="mt-3 text-xl font-semibold tracking-[-0.02em] text-foreground">
                    {g.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-foreground/70">{g.desc}</p>
                </div>
                <span className="mt-6 flex items-center gap-2 text-sm text-gongke-accent">
                  {g.meta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
