import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Code2, Users, Wrench } from 'lucide-react';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/community'),
    title: '试界 TryWorld 社区',
    description:
      '尝试，即世界。试界 TryWorld 是一个宁夏青年 AI 共创社区，从高校黑客松、项目组队与活动共创开始，让想法变成作品。',
  },
  '/community',
);

const PILLARS = [
  {
    no: '01',
    icon: Wrench,
    title: '项目实践与作品积累',
    body: '在组队共创和黑客松中完成 Demo、小应用或原型作品，把动手能力沉淀成可展示的项目经历。',
  },
  {
    no: '02',
    icon: Code2,
    title: '从入门到实战的技能训练',
    body: '从 AI 工具与提示词实践，到智能体和 AI 应用原型，再到需求梳理、原型搭建与 Demo 展示。',
  },
  {
    no: '03',
    icon: Users,
    title: '伙伴、信息与行业渠道',
    body: '认识本地学生青年和 AI 实践者，交流学习路径与项目想法，在协作中积累长期伙伴关系。',
  },
] as const;

export default function CommunityPage() {
  return (
    <div className="pb-16">
      <section className="ink-band grid-texture" aria-labelledby="community-heading">
        <div className="content-container py-14 md:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
            <div className="min-w-0">
              <p className="mono-caption text-gongke-onInk">EXPLORE BY TRYING</p>
              <h1
                id="community-heading"
                className="mt-4 font-display text-4xl font-extrabold leading-none tracking-tight text-gongke-paper glow-text sm:text-6xl lg:text-7xl"
              >
                尝试，即世界
              </h1>
              <p className="mt-5 max-w-[36rem] text-balance text-lg leading-relaxed text-gongke-paper/80">
                试界 TryWorld 是一个宁夏青年 AI 共创社区。我们从高校黑客松、项目组队和活动共创开始，
                让更多本地青年有机会接触 AI、上手实践，在共创中积累能力、作品和伙伴。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <span className="sticker text-gongke-orange">黑客松</span>
                <span className="sticker text-gongke-paper">组队</span>
                <span className="sticker text-gongke-onInk">共创</span>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  prefetch={false}
                  href="/tools"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-gongke-dark transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gongke-orange focus-visible:ring-offset-2 focus-visible:ring-offset-gongke-dark"
                >
                  先从一个工具开始
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <span className="text-sm text-gongke-paper/60">共建者入口即将开放</span>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="rounded-xl border border-primary/40 bg-background p-5 shadow-[8px_8px_0_rgba(242,105,60,0.18)]"
            >
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                <span className="h-2.5 w-2.5 rounded-full bg-gongke-onInk" />
                <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                <span className="ml-auto font-mono text-2xs text-white/50">tryworld.community</span>
              </div>
              <pre className="mt-4 overflow-x-auto font-mono text-sm leading-7 text-gongke-paper/90">
                <code>{`if (you.try) {\n  create();\n  better_together();\n}`}</code>
              </pre>
              <p className="mt-4 border-t border-white/10 pt-3 font-mono text-2xs text-gongke-onInk">
                {'// 被帮助过的人，也想成为帮助别人的人'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="content-container py-12 md:py-16">
        <section aria-labelledby="why-heading" className="grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div>
            <p className="mono-caption text-gongke-orange">01 / WHY</p>
            <h2 id="why-heading" className="mt-3 font-display text-3xl font-bold text-foreground">
              为什么做这件事
            </h2>
          </div>
          <div className="max-w-[48rem] space-y-5 text-base leading-loose text-foreground/75">
            <p>
              高二起，我开始自学 AI。一路上得到过不少人的帮助——前辈愿意交流、引荐机会，让我有机会参加黑客松、
              走进真实的项目实践。这份经历一直记着：被帮助过的人，也想成为帮助别人的人。
            </p>
            <p>
              回到家乡后，我发现身边缺少一个把 AI 同好聚到一起、把想法变成作品的本地场域。于是有了试界 TryWorld，
              希望把曾经收到的帮助继续传递下去。
            </p>
          </div>
        </section>

        <section aria-labelledby="doing-heading" className="mt-14 border-t border-border pt-10">
          <p className="mono-caption text-gongke-orange">02 / DOING</p>
          <h2 id="doing-heading" className="mt-3 font-display text-3xl font-bold text-foreground">
            我们在做什么
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {['高校 AI 黑客松', '项目组队实践', '活动共创'].map((title, i) => (
              <div key={title} className="rounded-xl border border-border bg-card p-5">
                <span className="mono-caption text-gongke-orange">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  从真实任务出发，一起动手、一起打磨作品，而不是只围观和接收通知。
                </p>
              </div>
            ))}
          </div>
          <p className="mt-5 rounded-lg border border-primary/30 bg-primary/[0.06] px-4 py-3 text-sm leading-relaxed text-gongke-onInk">
            现阶段活动与合作均在筹备推进中，具体形式、嘉宾、场地与支持资源以后续正式公告为准。
          </p>
        </section>

        <section aria-labelledby="gain-heading" className="mt-14 border-t border-border pt-10">
          <p className="mono-caption text-gongke-orange">03 / GAIN</p>
          <h2 id="gain-heading" className="mt-3 font-display text-3xl font-bold text-foreground">
            加入后能获得什么
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {PILLARS.map(({ no, icon: Icon, title, body }) => (
              <div key={no} className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                  <span className="mono-caption text-gongke-orange">{no}</span>
                  <Icon className="h-5 w-5 text-gongke-onInk" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            关于就业与实习：社区不承诺就业、实习或录用结果。我们能提供的是项目实战机会、作品与经历积累、
            伙伴协作和行业交流渠道。
          </p>
        </section>

        <section aria-labelledby="who-heading" className="mt-14 border-t border-border pt-10">
          <p className="mono-caption text-gongke-orange">04 / WHO</p>
          <h2 id="who-heading" className="mt-3 font-display text-3xl font-bold text-foreground">
            谁适合加入
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ['对 AI 有热情的人', '无论刚接触 AI 工具，还是已经做过小项目、有开发或技术经验。'],
              ['有一技之长的人', '设计、摄影、绘画、写作、组织、外联等不同特长都能在共创中找到位置。'],
              ['保持热爱的人', '暂时没有专长也没关系，从入门分享和组队实践开始，逐步积累技能和经验。'],
            ].map(([title, body]) => (
              <li key={title} className="rounded-xl border border-border bg-card p-5">
                <h3 className="text-lg font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14 rounded-xl border border-primary/40 bg-card p-6 md:p-8">
          <p className="mono-caption text-gongke-orange">OPENING SOON</p>
          <h2 className="mt-3 font-display text-2xl font-bold text-foreground">共建者入口即将开放</h2>
          <p className="mt-3 max-w-[42rem] text-sm leading-relaxed text-muted-foreground">
            社区还处在起步阶段，流程、活动形式和氛围都在摸索和完善之中。我们更希望成员真正参与进来——一起办活动、
            做项目、打磨作品，在共建中让社区越来越好。正式入口开放后会在本页与页脚同时上线。
          </p>
        </section>
      </div>
    </div>
  );
}
