export default function PostSkeleton() {
  return (
    <article className="reading post-skeleton" aria-busy="true" aria-label="Loading article">
      <header className="article-head">
        <div className="skel-line skel-back" />
        <div className="skel-line skel-title" />
        <div className="skel-line skel-title short" />
        <div className="skel-meta">
          <span className="skel-avatar" />
          <span className="skel-line skel-small" />
        </div>
      </header>
      <div className="reader">
        <div className="post-text">
          <div className="skel-line" />
          <div className="skel-line" />
          <div className="skel-line short" />
          <div className="skel-block" />
          <div className="skel-line" />
          <div className="skel-line short" />
        </div>
      </div>
    </article>
  )
}
