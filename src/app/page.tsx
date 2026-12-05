import type { Metadata } from 'next';
import {
  HomeCloser,
  HomeFriendLinks,
  HomeHero,
  HomeIndex,
  HomeNews,
  HomePicks,
  HomeScenes,
  HomeStatement,
} from '@/components/home-light';
import { SITE } from '@/lib/site';
import { canonical } from '@/lib/canonical';
import { withOg } from '@/lib/og';

export const metadata: Metadata = withOg(
  {
    ...canonical('/'),
    title: SITE.title,
    description: SITE.description,
  },
  '/',
);

/**
 * 首页（2026-11-29）。
 *
 * 旧版是「hero + 四条卡片带 + 26 个分类格」，一屏里 60 多个同形状的盒子；
 * 新版把首页收成一条阅读路径：大字 → 搜索 → 真实界面 → 三个选择 →
 * 判断 → 场景 → 工具表 → 资讯 → 收尾。扫读交给 `/tools`。
 */
export default function HomePage() {
  return (
    <div data-font="home">
      <HomeHero />
      <HomePicks />
      <HomeStatement />
      <HomeScenes />
      <HomeIndex />
      <HomeNews />
      <HomeCloser />
      <HomeFriendLinks />
    </div>
  );
}
