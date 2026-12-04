import Link from 'next/link';
import { AlertTriangle, ArrowRight, Check } from 'lucide-react';

/**
 * 场景指南的共用版式。
 *
 * 四条指南原先各自抄了一遍「报头 → 先明确边界 → 五个环节 → 时间表 →
 * 坑 → 下一步」的 JSX，只有文案与少量版式不同。抽成这一个组件后，改版式
 * 只需要改一处，新增指南只需要提供数据。
 *
 * `layout: 'grid'` 保留短剧页原来的两栏容器（右侧列目前为空，但那是页面
 * 现有的版式，不在这次清理里改动）。
 */

export type GuideStage = {
  no: string;
  title: string;
  body: readonly string[];
  picks: readonly (readonly [name: string, slug: string, why: string])[];
  compare: readonly [href: string, label: string] | null;
};

export type GuideTable = {
  id: string;
  title: string;
  columns: readonly [string, string, string];
  rows: readonly (readonly [string, string, string])[];
  footnote: string;
};

export type GuideNextStep = {
  href: string;
  label: string;
  note: string;
};

export type GuideData = {
  /** 面包屑最后一段，如「短剧」「论文」。 */
  crumb: string;
  /** 标题按行拆开；每行渲染成一个 block span。 */
  titleLines: readonly string[];
  intro: string;
  /** 报头下的三条元信息，如「约 12 分钟读完」。 */
  meta: readonly string[];
  boundary: { title: string; body: string };
  stages: readonly GuideStage[];
  table: GuideTable;
  pitfallsTitle: string;
  pitfalls: readonly (readonly [title: string, body: string])[];
  nextSteps: readonly GuideNextStep[];
  layout?: 'default' | 'grid';
};

export function GuideArticle({ data }: { data: GuideData }) {
  const body = (
    <>
      <section aria-labelledby="before-start">
        <h2
          id="before-start"
          className="text-2xl font-semibold tracking-[-0.02em] text-foreground"
        >
          {data.boundary.title}
        </h2>
        <p className="mt-3 text-[15px] leading-[1.85] text-foreground/75">
          {data.boundary.body}
        </p>
      </section>

      <section className="mt-12" aria-labelledby="stages-heading">
        <h2
          id="stages-heading"
          className="text-2xl font-semibold tracking-[-0.02em] text-foreground"
        >
          五个环节，按顺序做
        </h2>
        <div className="mt-6 space-y-12">
          {data.stages.map((s) => (
            <section key={s.no} aria-labelledby={`stage-${s.no}`}>
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-2xs text-muted-foreground">{s.no}</span>
                <h3
                  id={`stage-${s.no}`}
                  className="text-xl font-semibold tracking-[-0.02em] text-foreground"
                >
                  {s.title}
                </h3>
              </div>
              {s.body.map((p) => (
                <p key={p} className="mt-3 text-[15px] leading-[1.85] text-foreground/75">
                  {p}
                </p>
              ))}
              {s.picks.length > 0 && (
                <ul className="mt-5 space-y-2.5">
                  {s.picks.map(([name, slug, why]) => (
                    <li
                      key={slug}
                      className="flex gap-3 text-[15px] leading-relaxed text-foreground/75"
                    >
                      <Check
                        className="mt-1 h-4 w-4 shrink-0 text-gongke-accent"
                        aria-hidden="true"
                      />
                      <span>
                        <Link
                          prefetch={false}
                          href={`/tools/${slug}`}
                          className="font-medium text-foreground underline decoration-foreground/20 underline-offset-2 hover:decoration-gongke-accent"
                        >
                          {name}
                        </Link>
                        <span className="text-foreground/70"> —— {why}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {s.compare && (
                <p className="mt-3 text-sm text-muted-foreground">
                  还在二选一？
                  <Link
                    prefetch={false}
                    href={s.compare[0]}
                    className="ml-1 text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent"
                  >
                    {s.compare[1]}
                  </Link>
                </p>
              )}
            </section>
          ))}
        </div>
      </section>

      <section className="mt-14" aria-labelledby={data.table.id}>
        <h2
          id={data.table.id}
          className="text-2xl font-semibold tracking-[-0.02em] text-foreground"
        >
          {data.table.title}
        </h2>
        <div className="mt-4 overflow-hidden rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-foreground/[0.03] text-foreground/70">
              <tr>
                {data.table.columns.map((column) => (
                  <th key={column} className="px-4 py-2.5 font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-foreground/75">
              {data.table.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) => (
                    <td key={i} className="px-4 py-2.5">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {data.table.footnote}
        </p>
      </section>

      <section className="mt-14" aria-labelledby="pitfalls">
        <h2
          id="pitfalls"
          className="flex items-center gap-2 text-2xl font-semibold tracking-[-0.02em] text-foreground"
        >
          <AlertTriangle className="h-5 w-5 text-gongke-orange" aria-hidden="true" />
          {data.pitfallsTitle}
        </h2>
        <dl className="mt-5 space-y-4">
          {data.pitfalls.map(([title, text]) => (
            <div key={title}>
              <dt className="text-[15px] font-medium text-foreground">{title}</dt>
              <dd className="mt-1 text-[15px] leading-[1.8] text-foreground/70">{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-14" aria-labelledby="next-steps">
        <h2
          id="next-steps"
          className="text-2xl font-semibold tracking-[-0.02em] text-foreground"
        >
          下一步
        </h2>
        <ul className="mt-4 space-y-2 text-[15px] leading-relaxed">
          {data.nextSteps.map((step) => (
            <li key={step.href}>
              <Link
                prefetch={false}
                href={step.href}
                className="text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent"
              >
                {step.label}
              </Link>
              <span className="text-foreground/70"> —— {step.note}</span>
            </li>
          ))}
        </ul>
        <Link
          prefetch={false}
          href="/guides"
          className="mt-8 inline-flex items-center gap-2 text-sm text-foreground/70 hover:text-foreground"
        >
          返回全部指南
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </>
  );

  return (
    <div className="pb-16">
      <article>
        <header className="border-b border-border">
          <div className="content-container py-14 md:py-20">
            <nav className="text-[13px] text-muted-foreground" aria-label="面包屑">
              <Link prefetch={false} href="/guides" className="hover:text-foreground">
                场景指南
              </Link>
              <span className="mx-2">/</span>
              <span>{data.crumb}</span>
            </nav>
            <h1 className="mt-6 max-w-[20em] text-[clamp(28px,5.6vw,68px)] font-semibold leading-[1.08] tracking-[-0.04em] text-foreground">
              {data.titleLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h1>
            <p className="mt-6 max-w-[38em] text-[17px] leading-[1.75] text-foreground/70">
              {data.intro}
            </p>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted-foreground">
              {data.meta.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </p>
          </div>
        </header>

        {data.layout === 'grid' ? (
          <div className="content-container grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] lg:py-16">
            <div className="min-w-0">{body}</div>
          </div>
        ) : (
          <div className="content-container py-12 lg:py-16">
            <div className="max-w-[46rem]">{body}</div>
          </div>
        )}
      </article>
    </div>
  );
}