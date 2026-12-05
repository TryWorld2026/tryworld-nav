import type { Metadata, Viewport } from 'next';
// 字体声明由 scripts/generate-font-groups.mjs 生成（每组一条 @font-face 与
// body:has 映射），作为源码 CSS 引入，而不是留在 public/fonts/ 让 globals.css
// 用 `@import url(...)` 去引。原因只有一个字：串行。CSS 的 @import 必须等引用
// 它的那份样式表解析到那一行才发出请求，于是 globals.css → fonts.css → woff2
// 是三级瀑布，字体比首屏文字晚两个 RTT 才到。写成 import 之后两份 CSS 由
// webpack 合成同一个产物、同一个 <link>，字体请求与 CSS 同时发出。
import './globals.css';
import './fonts.css';
import { Header } from '@/components/header';
import { SiteFooter } from '@/components/site-footer';
import { SwRegister } from '@/components/sw-register';
import { SITE } from '@/lib/site';

export const metadata: Metadata = {
  // Absolute URLs need a base, or openGraph/twitter images resolve against
  // localhost and the preview cards break in production.
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: `%s - ${SITE.name}`,
  },
  description: SITE.description,
  keywords: SITE.keywords,
  authors: [{ name: SITE.name }],
  applicationName: SITE.name,
  // iOS「添加到主屏幕」以独立窗口打开所必需的元数据，与 `manifest.ts` 的
  // Android 路径互补（两套标准各读各的）。
  appleWebApp: {
    capable: true,
    title: SITE.name,
    statusBarStyle: 'default',
  },
  // 手机号在正文里出现时不自动变成拨号链接（工具介绍里常有版本号/数字）。
  formatDetection: { telephone: false },
  // The origin declares four icon flavours; the .ico and the apple-touch icon
  // are the two legacy clients still look for.
  icons: {
    icon: [
      { url: '/assets/site/icon.svg', type: 'image/svg+xml' },
      { url: '/assets/site/favicon-32.png', type: 'image/png', sizes: '32x32' },
    ],
    shortcut: { url: '/assets/site/favicon.ico', type: 'image/x-icon' },
    apple: {
      url: '/assets/site/apple-touch-icon.png',
      sizes: '180x180',
      type: 'image/png',
    },
  },
  openGraph: {
    title: SITE.title,
    description: SITE.description,
    type: 'website',
    locale: 'zh_CN',
    url: SITE.url,
    siteName: SITE.name,
    images: [{ url: SITE.ogImage, width: 1200, height: 630, alt: SITE.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE.title,
    description: SITE.description,
    images: [SITE.ogImage],
  },
};

/**
 * 单主题浅色站点：画布为 #FFFFFF，正文为 #0B0B0C，品牌橙 #F2693C 只做标记与焦点。
 * 这里没有 ThemeProvider，也没有 `prefers-color-scheme` 分支；`themeColor` 与
 * `--background` 保持一致。
 *
 * `viewportFit: 'cover'` 让页面延伸到 iPhone 的刘海与 Home 指示条区域。
 */
export const viewport: Viewport = {
  themeColor: '#FFFFFF',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      {/* body 只挂 `bg-background`，`min-h-screen` / `font-sans` /
          `text-foreground` 都来自 globals.css 的 body 规则。 */}
      <body className="bg-background">
        {/* 无 JS 时 `.reveal` 的初始 opacity:0 永远不会被 IntersectionObserver
            改成 data-in。资讯流/期报因此会整段空白。这里给一个纯 CSS 兜底。 */}
        <noscript>
          <style>{`.reveal{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        {/* 跳转到主内容的链接。 */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:inline-flex focus:h-10 focus:items-center focus:rounded-full focus:bg-foreground focus:px-5 focus:text-sm focus:font-medium focus:text-background focus:shadow-lg"
        >
          跳到主要内容
        </a>
        <Header />
        {/* 全站唯一的 `<main>` 地标。页面组件不要再渲染 `<main>`，用 `<div>`：
            嵌套 `<main>` 是无效 HTML，读屏会读出两个「主内容」地标。 */}
        <main id="main-content" className="min-w-0">
          {children}
        </main>
        <SiteFooter />
        <SwRegister />
      </body>
    </html>
  );
}
