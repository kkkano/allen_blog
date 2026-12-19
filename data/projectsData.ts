interface Project {
  title: string
  description: string
  descriptionEn: string
  href?: string
  imgSrc?: string
}

const projectsData: Project[] = [
  {
    title: 'FinSight',
    description: `Multi-agent 会话式金融研究平台。提供专业智能体（价格分析、新闻追踪、宏观经济、深度研究），支持实时流式响应、自动生成 8 章节投资报告和投资组合监控。采用 Native Tool-Calling Agent 与 FastAPI 构建。`,
    descriptionEn: `Multi-agent conversational financial research platform with specialized agents for price analysis, news tracking, macroeconomics, and deep research — featuring real-time streaming, automated 8-section investment reports, and portfolio monitoring, powered by a native tool-calling runtime and FastAPI.`,
    imgSrc: '/static/images/finsight.png',
    href: 'https://github.com/kkkano/FinSight',
  },
  {
    title: 'Tech Digest Daily',
    description: `AI 驱动的技术资讯聚合平台。每天自动推送 GitHub Trending、Hacker News、Product Hunt、Dev.to 热门内容到邮箱，支持 AI 智能总结和个性化推荐。`,
    descriptionEn: `AI-powered daily tech digest aggregating trending posts from GitHub Trending, Hacker News, Product Hunt, and Dev.to, with automated AI summarization and personalized email delivery.`,
    imgSrc: '/static/images/tech-digest-daily.png',
    href: 'https://github.com/kkkano/tech-digest-daily',
  },
  {
    title: 'AIGC BI',
    description: `基于 Spring Boot + MQ + AIGC 的智能数据分析平台。区别于传统 BI，用户只需要导入原始数据集并输入分析诉求，就能自动生成可视化图表及分析结论，实现数据分析的降本增效。`,
    descriptionEn: `AI-powered business intelligence platform built with Spring Boot, RabbitMQ, and LLMs. Upload raw datasets and describe your analysis goal in natural language to automatically generate charts and actionable insights.`,
    imgSrc: '/static/images/aigc-bi.png',
    href: 'https://github.com/kkkano/BI',
  },
  {
    title: 'OpenAI-Code-Review',
    description: `基于 GitHub Actions + OpenAI(ChatGLM) + Git/GitHub + 公众号模板消息实现，串联出从代码提交获取通知、Git 检出分支变化、使用 AI 评审代码并写入日志，再发送消息通知的完整自动化评审链路。`,
    descriptionEn: `Automated AI code review pipeline built with GitHub Actions, LLMs, and WeChat notifications — inspecting git diffs on every commit, logging structured review feedback, and pushing real-time alerts.`,
    imgSrc: '/static/images/openai-code-review.png',
    href: 'https://github.com/kkkano/openai-code-review',
  },
]

export default projectsData
