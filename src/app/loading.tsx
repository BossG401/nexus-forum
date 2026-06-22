// 路由级 loading：在 page server 组件拉取数据期间展示。
// 骨架样式与 InfiniteFeed 的内联骨架一致，保证切换时不突兀。
export default function Loading() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="加载中">
      {[1, 2, 3].map((i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex">
            <div className="w-16 border-r border-border bg-muted/50 py-4" />
            <div className="flex-1 space-y-3 p-5">
              <div className="h-5 w-32 animate-pulse rounded-full bg-muted" />
              <div className="h-6 w-2/3 animate-pulse rounded bg-muted" />
              <div className="h-4 w-full animate-pulse rounded bg-muted" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
