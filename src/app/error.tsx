"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertCircle, RotateCcw } from "lucide-react"

// 路由级错误边界：捕获本路由段内 server / client 组件抛出的未处理错误，
// 避免整页白屏。渲染在 root layout 内部（Navbar/侧栏仍在），仅替换 <main>。
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("[app-error]", error)
  }, [error])

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center animate-fade-in">
      <div className="grid size-12 place-items-center rounded-xl bg-destructive/10 text-destructive">
        <AlertCircle size={24} />
      </div>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-foreground">出错了</h2>
        <p className="text-sm text-muted-foreground">
          页面加载时发生异常。可以重试，或返回首页继续浏览。
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <RotateCcw size={15} />
          重试
        </button>
        <Link
          href="/"
          className="inline-flex h-9 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
        >
          返回首页
        </Link>
      </div>
    </div>
  )
}
