export type BlogLoadStatus = 'loading' | 'ready' | 'error';

interface BlogStatusProps {
  status: Exclude<BlogLoadStatus, 'ready'>;
  onRetry: () => void;
}

// Shown in place of the post list while posts load or when loading fails.
export function BlogStatus({ status, onRetry }: BlogStatusProps) {
  if (status === 'loading') {
    return (
      <div className="no-posts blog-status" role="status" aria-live="polite">
        <p>Loading blog posts...</p>
      </div>
    );
  }

  return (
    <div className="no-posts blog-status" role="alert">
      <p>Blog posts could not be loaded. Check your connection and try again.</p>
      <button type="button" className="blog-retry-btn" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
