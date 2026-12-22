export type Locale = 'zh' | 'en'

export const LOCALE_COOKIE = 'blog-locale'
export const LOCALE_HEADER = 'x-blog-locale'
export const DEFAULT_LOCALE: Locale = 'zh'

export const CHINESE_TIMEZONES = new Set([
  'Asia/Shanghai',
  'Asia/Chongqing',
  'Asia/Harbin',
  'Asia/Urumqi',
  'Asia/Kashgar',
  'Asia/Hong_Kong',
  'Asia/Macau',
  'Asia/Taipei',
])

export function isLocale(value: unknown): value is Locale {
  return value === 'zh' || value === 'en'
}

export function getLocaleFromPathname(pathname: string | null | undefined): Locale {
  if (!pathname) return DEFAULT_LOCALE
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'zh'
}

export function stripLocalePrefix(pathname: string): string {
  if (pathname === '/en') return '/'
  if (pathname.startsWith('/en/')) return pathname.slice(3) || '/'
  return pathname || '/'
}

export function localizePath(path: string, locale: Locale): string {
  if (!path.startsWith('/')) return path
  if (
    path.startsWith('/api') ||
    path.startsWith('/studio') ||
    path.startsWith('/static') ||
    path === '/feed.xml'
  ) {
    return path
  }
  const clean = stripLocalePrefix(path)
  if (locale === 'zh') return clean
  return clean === '/' ? '/en' : `/en${clean}`
}

export function detectLocaleFromSignals({
  acceptLanguage,
  timezone,
}: {
  acceptLanguage?: string | null
  timezone?: string | null
}): Locale {
  if (acceptLanguage) {
    const primary = acceptLanguage
      .split(',')
      .map((part) => part.split(';')[0]?.trim().toLowerCase())
      .find(Boolean)
    if (primary) {
      if (primary.startsWith('zh')) return 'zh'
      if (primary.startsWith('en')) return 'en'
    }
  }

  if (timezone) {
    return CHINESE_TIMEZONES.has(timezone) ? 'zh' : 'en'
  }

  return DEFAULT_LOCALE
}

export const navItems: Array<{ href: string; zh: string; en: string }> = [
  { href: '/', zh: '首页', en: 'Home' },
  { href: '/blog', zh: '文章', en: 'Blog' },
  { href: '/moments', zh: '片刻', en: 'Moments' },
  { href: '/tags', zh: '标签', en: 'Tags' },
  { href: '/projects', zh: '项目', en: 'Projects' },
  { href: '/about', zh: '关于', en: 'About' },
]

export const messages = {
  zh: {
    skipToContent: '跳到正文',
    homeAria: 'Allen’s Blog 首页',
    mainNavAria: '主导航',
    mobileMenuAria: '导航菜单',
    mobileNavAria: '移动导航',
    aboutAllenAria: '关于 Allen',
    bio: '写代码，也写下没想明白的事。',
    recentPosts: '最近文章',
    allPosts: '全部文章',
    noPosts: '暂无文章',
    minuteRead: (m: number) => `${m} 分钟`,
    moreTagsAria: (n: number) => `其余 ${n} 个标签`,
    allFilter: '全部',
    moreTags: '更多标签',
    paginationAria: '文章分页',
    prevPageAria: '上一页',
    nextPageAria: '下一页',
    tagsTitle: '标签',
    tagCount: (n: number) => `${n} 个标签`,
    noTags: '暂无标签',
    projectsTitle: '项目',
    momentsTitle: '片刻',
    momentsSubtitle: '先记下来，想明白了再说。',
    momentsLoading: '正在翻开最近的片刻…',
    momentsEmpty: '这里还没有片刻，等第一条记录落下来。',
    momentsError: '暂时无法载入片刻，请稍后再试。',
    momentsAttachments: {
      film: '看过',
      music: '在听',
      book: '读过',
      link: '分享',
    },
    momentImageOpenAria: (index: number, total: number) => `查看大图（第 ${index} / ${total} 张）`,
    momentLightboxCloseAria: '关闭大图预览',
    momentLightboxPrevAria: '上一张图片',
    momentLightboxNextAria: '下一张图片',
    tocTitle: '目录',
    tocAria: '文章目录',
    viewSource: '查看原文',
    viewDiscussion: '查看讨论',
    commentsAria: '评论',
    neighborsAria: '相邻文章',
    prevPost: '上一篇',
    nextPost: '下一篇',
    toCommentsAria: '前往评论',
    backToTopAria: '回到页首',
    searchAria: '搜索文章',
    searchTitle: '搜索文章 (Ctrl K)',
    searchLabel: '搜索文章',
    searchPlaceholder: '搜索标题、摘要或标签',
    searchCloseAria: '关闭搜索',
    searchResultsAria: '搜索结果',
    searchFailed: '文章索引加载失败',
    searchLoading: '正在加载…',
    searchHits: (n: number) => `找到 ${n} 篇文章`,
    searchRetry: '重试',
    themeLabel: '切换主题',
    themePrefix: '外观',
    themeModes: {
      light: '浅色',
      dark: '深色',
      gradient: '渐变',
      system: '跟随系统',
    },
    motionEnabled: '交互动效',
    motionReduced: '跟随系统减弱动效',
    newsletterTitle: '订阅新文章',
    newsletterEmailAria: '邮箱地址',
    newsletterPlaceholder: '你的邮箱地址',
    newsletterSubmitted: '已提交',
    newsletterSubmitting: '提交中…',
    newsletterSubmit: '订阅',
    newsletterVerifyHint: '请在新页面完成验证，再查看邮箱中的确认信。',
    newsletterError: '暂时无法订阅，请稍后重试。',
    newsletterNetworkError: '网络连接失败，请稍后重试。',
    newsletterFallback: '备用订阅入口',
    notFoundTitle: '404 · 页面走丢了',
    backHome: '返回首页',
    switchLangAria: 'Switch to English',
    switchLangTitle: 'Switch to English',
    switchLangBadge: 'EN',
    untranslatedNotice: '',
  },
  en: {
    skipToContent: 'Skip to content',
    homeAria: 'Allen’s Blog Home',
    mainNavAria: 'Main navigation',
    mobileMenuAria: 'Navigation menu',
    mobileNavAria: 'Mobile navigation',
    aboutAllenAria: 'About Allen',
    bio: 'Writing code, and writing down what I am still figuring out.',
    recentPosts: 'Recent Posts',
    allPosts: 'All Posts',
    noPosts: 'No posts yet.',
    minuteRead: (m: number) => `${m} min read`,
    moreTagsAria: (n: number) => `${n} more tags`,
    allFilter: 'All',
    moreTags: 'More Tags',
    paginationAria: 'Pagination',
    prevPageAria: 'Previous page',
    nextPageAria: 'Next page',
    tagsTitle: 'Tags',
    tagCount: (n: number) => `${n} tags`,
    noTags: 'No tags yet.',
    projectsTitle: 'Projects',
    momentsTitle: 'Moments',
    momentsSubtitle: 'Notes captured first, figured out later.',
    momentsLoading: 'Loading recent moments…',
    momentsEmpty: 'No moments here yet.',
    momentsError: 'Unable to load moments right now. Please try again later.',
    momentsAttachments: {
      film: 'Watched',
      music: 'Listening',
      book: 'Read',
      link: 'Shared',
    },
    momentImageOpenAria: (index: number, total: number) => `View full image (${index} of ${total})`,
    momentLightboxCloseAria: 'Close image preview',
    momentLightboxPrevAria: 'Previous image',
    momentLightboxNextAria: 'Next image',
    tocTitle: 'Contents',
    tocAria: 'Table of contents',
    viewSource: 'View Source',
    viewDiscussion: 'Discussions',
    commentsAria: 'Comments',
    neighborsAria: 'Adjacent posts',
    prevPost: 'Previous',
    nextPost: 'Next',
    toCommentsAria: 'Jump to comments',
    backToTopAria: 'Back to top',
    searchAria: 'Search posts',
    searchTitle: 'Search posts (Ctrl K)',
    searchLabel: 'Search',
    searchPlaceholder: 'Search titles, summaries, or tags',
    searchCloseAria: 'Close search',
    searchResultsAria: 'Search results',
    searchFailed: 'Failed to load search index',
    searchLoading: 'Loading…',
    searchHits: (n: number) => `${n} ${n === 1 ? 'post' : 'posts'} found`,
    searchRetry: 'Retry',
    themeLabel: 'Switch theme',
    themePrefix: 'Theme',
    themeModes: {
      light: 'Light',
      dark: 'Dark',
      gradient: 'Gradient',
      system: 'System',
    },
    motionEnabled: 'Motion effects',
    motionReduced: 'Reduced motion (system)',
    newsletterTitle: 'Subscribe to new posts',
    newsletterEmailAria: 'Email address',
    newsletterPlaceholder: 'Your email address',
    newsletterSubmitted: 'Subscribed',
    newsletterSubmitting: 'Submitting…',
    newsletterSubmit: 'Subscribe',
    newsletterVerifyHint: 'Complete verification in the new tab, then check your inbox.',
    newsletterError: 'Unable to subscribe right now. Please try again later.',
    newsletterNetworkError: 'Network error. Please try again later.',
    newsletterFallback: 'Fallback signup link',
    notFoundTitle: '404 · Page Not Found',
    backHome: 'Back to Home',
    switchLangAria: '切换为中文',
    switchLangTitle: '切换为中文',
    switchLangBadge: '中',
    untranslatedNotice:
      'English translation for this article is not ready yet — displaying the original Chinese version.',
  },
} as const

export type Messages = (typeof messages)[Locale]

export function getMessages(locale: Locale): Messages {
  return messages[locale]
}
