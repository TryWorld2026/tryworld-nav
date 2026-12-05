import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { ProsePage } from '@/components/prose-page';
import { allCategories, tools } from '@/lib/data';
import { VERDICTS } from '@/lib/tool-verdicts';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

const VERDICT_COUNT = Object.keys(VERDICTS).length;

export const metadata: Metadata = withOg(
  {
    ...canonical('/about'),
    title: '关于我们',
    description: `试界 TryWorld：${tools.length} 个 AI 工具、${VERDICT_COUNT} 条编辑判断。不按热度排，写清适合谁、不适合谁、和谁二选一。`,
  },
  '/about',
);

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      prefetch={false}
      href={href}
      className="text-[#B8401C] underline decoration-border underline-offset-4 transition-colors hover:decoration-[#B8401C]"
    >
      {children}
    </Link>
  );
}

export default function AboutPage() {
  return (
    <div data-font="about">
      <ProsePage
        title="关于我们"
      intro={`试界 TryWorld 是一个不按热度排的 AI 工具导航：${tools.length} 个工具，${VERDICT_COUNT} 条编辑判断，写清适合谁、不适合谁、和谁二选一。`}
    >
      <div className="grid grid-cols-3 gap-2 border-y border-border py-5">
        <div>
          <div className="text-[28px] font-semibold leading-none tracking-[-0.03em]">{tools.length}</div>
          <div className="mt-1.5 text-[12px] text-muted-foreground">工具</div>
        </div>
        <div>
          <div className="text-[28px] font-semibold leading-none tracking-[-0.03em]">{allCategories.length}</div>
          <div className="mt-1.5 text-[12px] text-muted-foreground">分类</div>
        </div>
        <div>
          <div className="text-[28px] font-semibold leading-none tracking-[-0.03em]">{VERDICT_COUNT}</div>
          <div className="mt-1.5 text-[12px] text-muted-foreground">条编辑判断</div>
        </div>
      </div>

      <h2>为什么做这个站</h2>
      <p>
        AI 工具目录已经够多了。缺的不是更多链接，而是排除：这个工具适合我吗？和另一个比，
        应该选哪个？大多数榜单按热度、流量或收录顺序排，读完仍然要自己判断。
      </p>
      <p>
        我们把编辑判断单独写出来：适合谁、不适合谁、和同类差在哪、起价多少。已知要做什么时，
        用 <TextLink href="/decide">/decide</TextLink> 按任务、预算和平台筛到 3 个候选，
        并说明为什么没选另外几个。
      </p>

      <h2>站里有什么</h2>
      <ul>
        <li>
          <strong>工具索引</strong>：<TextLink href="/tools">/tools</TextLink> 收录 {tools.length}{' '}
          个工具、{allCategories.length} 个分类，支持搜索、分类、标签、价格、平台与排序；
          筛选条件写进 URL，刷新和分享都不丢。
        </li>
        <li>
          <strong>怎么选</strong>：<TextLink href="/decide">/decide</TextLink> 用 16 个任务 ×
          预算 × 平台，从 {VERDICT_COUNT} 个有编辑判断的工具里筛出 3 个候选；结果页写明依据，
          也写明「我们没选它」。
        </li>
        <li>
          <strong>二选一</strong>：<TextLink href="/compare">/compare</TextLink>{' '}
          只生成编辑亲手写下 <code>vs</code> 的组合，先摆事实，再并排判断。
        </li>
        <li>
          <strong>资讯</strong>：<TextLink href="/news">/news</TextLink> 使用 AIHOT 的资讯流与
          日报 / 周报 / 月报 / 热点；打开页面后再同步一次最新内容。
        </li>
        <li>
          <strong>Token 羊毛</strong>：<TextLink href="/free-tokens">/free-tokens</TextLink>{' '}
          整理每天 / 每周 / 每月能领的免费额度，打开后经同源 Worker 同步。
        </li>
        <li>
          <strong>收藏与工具栈</strong>：<TextLink href="/favorites">/favorites</TextLink>{' '}
          勾选 2–4 个工具生成对比表，可导出、可分享；数据只存在本机。
        </li>
      </ul>

      <h2>我们的原则</h2>
      <ul>
        <li>
          <strong>事实与判断分开。</strong> 价格、平台、更新时间是目录事实；适合谁、不适合谁是
          编辑判断。没有判断的页面降级成「目录事实」，不编造适合 / 不适合。
        </li>
        <li>
          <strong>收录不等于推荐。</strong> 收录只说明它在市场上存在；推荐是「它适合某个任务」
          的判断。只有有判断的工具才进 <code>/decide</code> 的候选池。
        </li>
        <li>
          <strong>不按热度排。</strong> 默认顺序不是热度榜；<code>/decide</code>{' '}
          用硬条件与可解释规则排序，页面上不出现分数，也不写「AI 推荐」。
        </li>
        <li>
          <strong>缺数据就写缺。</strong> 没有价格写「未标注」，没有判断写「未写判断」；
          不用推测填空。
        </li>
        <li>
          <strong>不接广告，不出售排序。</strong> 本站非商业；如果未来商业化，会先处理授权与
          利益披露，再上线。
        </li>
        <li>
          <strong>本机优先。</strong> 收藏和工具栈只存 localStorage；不上传、不需要账号。
        </li>
      </ul>

      <h2>试界 TryWorld 社区</h2>
      <p>
        这个导航站也是社区的工具底座。TryWorld 是一个宁夏青年 AI 共创社区，
        座右铭是「尝试，即世界。Explore by Trying.」。我们从高校 AI 黑客松、项目组队和
        活动共创开始，让更多本地青年有机会接触 AI、上手实践，在共创中积累能力、作品和伙伴。
      </p>
      <p>
        <TextLink href="/community">了解试界 TryWorld 社区 →</TextLink>
      </p>

      <h2>数据、更新与边界</h2>
      <p>
        工具目录、编辑判断和资讯在构建时生成静态页；站点每天定时构建部署，所以新工具、
        新判断和新资讯会随构建上线。资讯与 Token 羊毛在打开页面后还会再同步一次。
      </p>
      <p>
        编辑判断是人工维护的，不是抓取产物；<code>npm run verdicts:draft</code>{' '}
        只把候选写到 <code>work/</code>，不会自动发布。资讯与免费额度来自 AIHOT，
        遵守其公开使用规则，保留来源与原文链接；工具图标与截图版权归各产品所有。
        更多边界见 <TextLink href="/privacy-policy">隐私政策</TextLink>。
      </p>

      <h2>联系我们</h2>
      <p>
        内容纠错、下架请求或功能建议：在线提交入口尚未开放，在此之前请通过你看到本页的
        途径联系维护者；入口开放后会在本页与页脚同时上线。
      </p>
      <p>
        本站不接广告，也不出售任何位置的排序。少数工具的「访问官网」可能使用产品方提供的
        分发链接，与收录顺序无关；如你在意，可自行搜索产品名进入官网。
      </p>
    </ProsePage>
    </div>
  );
}
