import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, AlertTriangle, Check } from 'lucide-react';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/guides/short-drama'),
    title: '短剧从剧本到成片：一条能跑通的 AI 工具链 | 试界 TryWorld',
    description:
      '面向 1–3 人小团队的竖屏短剧流程：剧本、角色、分镜、镜头生成、配音口型、剪辑出海。每一步做什么、用什么、哪里最容易翻车。',
  },
  '/guides/short-drama',
);

const STAGES = [
  {
    no: '01',
    title: '剧本：先写 30 秒，再写 3 分钟',
    body: [
      '短剧的生死在前 30 秒。先写一个能独立成立的开场钩子，再往里填人物和前情；顺序反过来，写出来的多半是“背景介绍”。',
      '一集 1–2 分钟时，建议只放一个核心冲突、两次反转，结尾留一个必须看下一集的钩子。把每集当成独立产品，而不是长片的切片。',
    ],
    picks: [
      ['剧云', 'jucloud', '中文剧本、分集大纲；有永久免费版本，团队协作与高级功能走订阅。'],
      ['蛙蛙写作', 'wawawriter', '偏网文与长篇连载，适合先有小说再改短剧的项目。'],
      ['DeepSeek', 'deepseek', '免费网页版可用，适合做人物小传、对白打磨和分集节奏推演。'],
    ],
    compare: ['/compare/wawawriter-vs-laper-ai', '蛙蛙写作 vs Laper AI'],
  },
  {
    no: '02',
    title: '角色与分镜：先锁脸，再谈镜头',
    body: [
      '角色一致性是短剧里最容易崩的一环。做法不是“多生成几次碰运气”，而是先定一张标准正面图，再用同一模型、同一参考图去派生三视图和表情。',
      '分镜只需要画到“能看懂机位和动作”，不必精细。每格写清：景别、角色朝向、动作、镜头运动。后面生成视频时，这四样就是提示词的骨架。',
    ],
    picks: [
      ['即梦AI', 'jimeng-ai', '中文提示友好，图生图与参考图链路完整，适合做角色定妆与分镜。'],
      ['哩布哩布AI', 'liblib', '模型与 LoRA 生态大，适合需要固定画风或特定角色模型的项目。'],
      ['星流', 'xingliu', '偏向设计感与画面质感，适合做海报、封面与关键帧。'],
    ],
    compare: ['/compare/liblib-vs-midjourney', '哩布哩布 vs Midjourney'],
  },
  {
    no: '03',
    title: '镜头生成：5 秒一条，别贪长',
    body: [
      '当前模型在 5–10 秒内最稳。一个 3 分钟片子按 30–40 个镜头拆，每个镜头单独生成、单独选片，最后在剪辑里接起来。',
      '能给首尾帧就给首尾帧；运动幅度写小一点（“缓慢推近”“轻微侧移”），比“快速环绕”成功率高得多。每个镜头生成 3–5 次再选，是正常成本，不是浪费。',
    ],
    picks: [
      ['可灵AI', 'klingai', '人物与镜头运动稳定，适合对话和情绪镜头；有免费额度。'],
      ['海螺视频', 'hailuoai-video', '运动幅度大、画面冲击强，适合动作与转场。'],
      ['Vidu', 'vidu', '图生视频与参考一致性表现好，适合角色反复出镜的段落。'],
      ['Runway', 'runway', '镜头控制与编辑工具成熟，适合需要精细调度的镜头。'],
    ],
    compare: ['/compare/klingai-vs-jimeng-ai', '可灵 vs 即梦'], 
  },
  {
    no: '04',
    title: '配音与口型：声音先定，画面后配',
    body: [
      '先配音、再生成或调整口型，返工最少。反过来先出画面再找声音，口型和对白长度几乎一定要重做。',
      '对白多的段落，优先用“音频驱动口型”的工具；旁白和独白则用配音工具直接出音轨，再把音轨交给剪辑。',
    ],
    picks: [
      ['ElevenLabs', 'elevenlabs', '多语种配音与声音克隆，适合需要稳定音色的系列内容。'],
      ['讯飞听见', 'iflyrec', '中文转写与配音链路完整，适合中文对白为主的团队。'],
      ['HeyGen', 'heygen', '数字人口播与口型同步，适合讲解、带货和一人多角。'],
      ['Gaga', 'gaga-art', '人物对话的口型与表演，适合近景对话镜头。'],
    ],
    compare: ['/compare/shanjian-vs-chanjing', '闪剪 vs 蝉镜'],
  },
  {
    no: '05',
    title: '剪辑、字幕与出海',
    body: [
      '剪辑阶段只做三件事：把镜头接顺、把字幕压准、把声音拉平。不要在剪辑里继续“生成新镜头”，那会把工期拖成无底洞。',
      '要出海时，字幕和配音一起本地化；只翻字幕不配口型，观众会立刻出戏。',
    ],
    picks: [
      ['必剪Studio', 'bilibili-studio', '免费数字分身与站内投稿流程，适合 B 站向内容。'],
      ['开拍', 'kaipai', '提词、美颜、字幕一体，适合真人出镜的口播短剧。'],
      ['Rask', 'rask', '视频翻译与 AI 配音，支持多语种，适合批量出海。'],
      ['云幕同声', 'yunmuts', '视频翻译与配音，面向短剧出海与跨境电商。'],
    ],
    compare: ['/compare/rask-vs-dublyai', 'Rask vs Dubly.AI'],
  },
] as const;

const PITFALLS = [
  ['角色每集换脸', '没有固定参考图，或每个镜头都换模型。先做角色卡，再锁模型与参考图。'],
  ['一个镜头写 15 秒', '模型撑不住长镜头。拆成 3 个 5 秒镜头，在剪辑里接。'],
  ['先画面后配音', '对白长度对不上，口型全废。先出音轨，再驱动画面。'],
  ['在剪辑里继续生成', '越补越乱。生成阶段结束再进剪辑，缺镜头列清单回生成阶段补。'],
  ['直接拿生成视频投流', '平台对 AI 内容有标识与审核要求，先读清楚再投，别等限流才回头改。'],
] as const;

export default function ShortDramaGuidePage() {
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
              <span>短剧</span>
            </nav>
            <h1 className="mt-6 max-w-[20em] text-[clamp(28px,5.6vw,68px)] font-semibold leading-[1.08] tracking-[-0.04em] text-foreground">
              <span className="block">短剧从剧本到成片：</span>
              <span className="block">一条能跑通的 AI 工具链</span>
            </h1>
            <p className="mt-6 max-w-[38em] text-[17px] leading-[1.75] text-foreground/70">
              写给 1–3 人的小团队：预算有限、没有摄影棚、要在一周内交出第一条能发的竖屏短剧。
              下面是按工序排的顺序，不是工具清单。
            </p>
            <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted-foreground">
              <span>约 12 分钟读完</span>
              <span>5 个环节</span>
              <span>工具价格以官网为准</span>
            </p>
          </div>
        </header>

        <div className="content-container grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] lg:py-16">
          <div className="min-w-0">
            <section aria-labelledby="before-start">
              <h2 id="before-start" className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                先明确它不解决什么
              </h2>
              <p className="mt-3 text-[15px] leading-[1.85] text-foreground/75">
                这条链能帮你把“想法”变成“能发的成片”，但它不解决表演、台词功底和投流。
                如果项目依赖演员的细微表情、长镜头调度或品牌级美术，AI 生成目前仍是辅助，不是替代。
                另外，各平台对 AI 生成内容有标识和审核要求，发布前按平台规则处理。
              </p>
            </section>

            <section className="mt-12" aria-labelledby="stages-heading">
              <h2 id="stages-heading" className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                五个环节，按顺序做
              </h2>
              <div className="mt-6 space-y-12">
                {STAGES.map((s) => (
                  <section key={s.no} aria-labelledby={`stage-${s.no}`}>
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-2xs text-muted-foreground">{s.no}</span>
                      <h3 id={`stage-${s.no}`} className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                        {s.title}
                      </h3>
                    </div>
                    {s.body.map((p) => (
                      <p key={p} className="mt-3 text-[15px] leading-[1.85] text-foreground/75">
                        {p}
                      </p>
                    ))}
                    <ul className="mt-5 space-y-2.5">
                      {s.picks.map(([name, slug, why]) => (
                        <li key={slug} className="flex gap-3 text-[15px] leading-relaxed text-foreground/75">
                          <Check className="mt-1 h-4 w-4 shrink-0 text-gongke-accent" aria-hidden="true" />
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

            <section className="mt-14" aria-labelledby="time-budget">
              <h2 id="time-budget" className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                一条 3 分钟样片，时间花在哪
              </h2>
              <div className="mt-4 overflow-hidden rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-foreground/[0.03] text-foreground/70">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">环节</th>
                      <th className="px-4 py-2.5 font-medium">实际耗时</th>
                      <th className="px-4 py-2.5 font-medium">主要成本</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-foreground/75">
                    <tr>
                      <td className="px-4 py-2.5">剧本与分集</td>
                      <td className="px-4 py-2.5">2–3 小时</td>
                      <td className="px-4 py-2.5">主要是人</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">角色卡与分镜</td>
                      <td className="px-4 py-2.5">3–4 小时</td>
                      <td className="px-4 py-2.5">图像生成额度</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">30–40 个镜头生成</td>
                      <td className="px-4 py-2.5">6–10 小时</td>
                      <td className="px-4 py-2.5">视频生成时长/积分</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">配音与口型</td>
                      <td className="px-4 py-2.5">1–2 小时</td>
                      <td className="px-4 py-2.5">配音字符数</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5">剪辑、字幕、导出</td>
                      <td className="px-4 py-2.5">3–5 小时</td>
                      <td className="px-4 py-2.5">主要是人</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                合计约 2–3 个工作日。真正的变量是镜头返工率：角色一致性做得越早，后面越省。
                各工具的免费额度和价格不同，以官网当期定价为准。
              </p>
            </section>

            <section className="mt-14" aria-labelledby="pitfalls">
              <h2 id="pitfalls" className="flex items-center gap-2 text-2xl font-semibold tracking-[-0.02em] text-foreground">
                <AlertTriangle className="h-5 w-5 text-gongke-orange" aria-hidden="true" />
                五个最常见的翻车点
              </h2>
              <dl className="mt-5 space-y-4">
                {PITFALLS.map(([title, body]) => (
                  <div key={title}>
                    <dt className="text-[15px] font-medium text-foreground">{title}</dt>
                    <dd className="mt-1 text-[15px] leading-[1.8] text-foreground/70">{body}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="mt-14" aria-labelledby="next-steps">
              <h2 id="next-steps" className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
                下一步
              </h2>
              <ul className="mt-4 space-y-2 text-[15px] leading-relaxed">
                <li>
                  <Link prefetch={false} href="/decide" className="text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent">
                    用「帮我选」按任务与预算缩到 3 个候选
                  </Link>
                  <span className="text-foreground/70"> —— 不确定先买哪个时用。</span>
                </li>
                <li>
                  <Link prefetch={false} href="/tools?cat=ai-video-animation" className="text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent">
                    按「AI 视频/动画」浏览全部工具
                  </Link>
                  <span className="text-foreground/70"> —— 想看更多备选时用。</span>
                </li>
                <li>
                  <Link prefetch={false} href="/collections/ai-digital-human-tools" className="text-gongke-accent underline decoration-gongke-accent/30 underline-offset-2 hover:decoration-gongke-accent">
                    数字人工具集合
                  </Link>
                  <span className="text-foreground/70"> —— 需要真人口播或虚拟主播时用。</span>
                </li>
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
          </div>
        </div>
      </article>
    </div>
  );
}
