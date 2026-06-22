import Link from "next/link"
import { Compass } from "lucide-react"

// 自定义 404：覆盖 Next 默认页。post/[id] 调用 notFound()（帖子不存在）
// 以及未匹配路由时都会渲染此处。
export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center animate-fade-in">
      <div className="grid size-12 place-items-center rounded-xl bg-muted text-muted-foreground">
        <Compass size={24} />
      </div>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-foreground">页面不存在</h2>
        <p className="text-sm text-muted-foreground">
          可能链接已失效，或该帖子已被删除。
        </p>
      </div>
      <Link
        href="/"
        className="inline-flex h-9 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        返回首页
      </Link>
    </div>
  )
}
