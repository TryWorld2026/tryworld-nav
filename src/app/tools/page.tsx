import type { Metadata } from 'next';
import { ToolsExplorer } from '@/components/tools-explorer';
import { PageHeader } from '@/components/page-header';
import { allCategories, tags, tools } from '@/lib/data';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/tools'),
    title: '全部工具',
    description:
      '浏览试界 TryWorld 收录的所有 AI 工具与智能体，支持按分类、标签、价格、平台筛选，可按最近更新排序。',
  },
  '/tools',
);

/**
 * `/tools`（2026-11-29 浅色极简版）。
 *
 * 页面只做一件事：让人在 2081 条里快速收窄到一条。头部是标题与搜索，
 * 中间是筛选条，下面是可扫读的索引行 —— 不再有常驻左栏，也不再铺卡片墙。
 *
 * 筛选状态仍然全部走 URL（`ToolsExplorer`），所以这个页面不接 `searchParams`，
 * 静态导出下 `?q=…` 照旧可用。
 */
export default function ToolsPage() {
  return (
    <div className="content-container" data-font="tools-index">
      <PageHeader
        className="pt-14 md:pt-24"
        eyebrow="Index · 工具索引"
        title="全部工具"
        description={`${tools.length} 个 AI 工具与智能体，${allCategories.length} 个场景。每一行都是可比较的事实：价格、平台、最后更新。点进去，有编辑判断的看「适合谁 / 不适合谁」，没写判断的看同类规模与价格事实。`}
      />

      <div className="mt-11 pb-10">
        <ToolsExplorer categories={allCategories} tags={tags} />
      </div>
    </div>
  );
}
