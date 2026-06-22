"use client"

import { useEffect } from "react"

// 全局错误边界：当 root layout 自身抛错时触发。它会替换整个 root layout
// （含 ThemeProvider / 主题脚本），因此必须自带 <html><body>，且不依赖
// 语义 token / .dark 主题类（此时主题机制尚未就绪）。配色内联，固定深色，
// 与站点默认深色主题一致。
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("[global-error]", error)
  }, [error])

  return (
    <html lang="zh-CN">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
          padding: "1rem",
          textAlign: "center",
          background: "#0a0a0a",
          color: "#fafafa",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>站点出现严重错误</h1>
        <p style={{ margin: 0, fontSize: 14, color: "#a1a1aa" }}>
          页面骨架加载失败。请重试，或稍后再回来。
        </p>
        <button
          type="button"
          onClick={reset}
          style={{
            height: 36,
            padding: "0 16px",
            borderRadius: 12,
            border: "none",
            background: "#ff5c1a",
            color: "#ffffff",
            fontSize: 14,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          重试
        </button>
      </body>
    </html>
  )
}
