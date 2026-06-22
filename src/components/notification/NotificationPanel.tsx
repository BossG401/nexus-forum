"use client"

import * as React from "react"
import { Bell, CheckCheck, Loader2, MessageSquare, ThumbsUp } from "lucide-react"
import { useRouter } from "next/navigation"
import { signIn, useSession } from "next-auth/react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
} from "@/actions/notification"
import { cn } from "@/lib/utils"
import type { NotificationItem } from "@/lib/types"

interface NotificationPanelProps {
  /** 服务端传入的初始未读数，用于首次渲染徽章 */
  unreadCount: number
}

export function NotificationPanel({ unreadCount }: NotificationPanelProps) {
  const router = useRouter()
  const { status } = useSession()

  const [open, setOpen] = React.useState(false)
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([])
  const [loading, setLoading] = React.useState(false)
  const [localUnread, setLocalUnread] = React.useState(unreadCount)
  const [prevUnreadCount, setPrevUnreadCount] = React.useState(unreadCount)
  // 服务端 prop 变化时同步本地未读计数（layout.tsx revalidatePath 后传入新值）。
  // 采用 React 官方推荐的"渲染期按 prev 比较调整 state"模式，避免在 effect 内同步 setState。
  if (unreadCount !== prevUnreadCount) {
    setPrevUnreadCount(unreadCount)
    setLocalUnread(unreadCount)
  }

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    // 在事件处理器中设置 loading，避免在 effect 内同步 setState
    if (nextOpen) setLoading(true)
  }

  // 打开面板时拉取最新通知
  React.useEffect(() => {
    if (!open) return
    getNotifications()
      .then(setNotifications)
      .finally(() => setLoading(false))
  }, [open])

  // ── 单条已读 + 跳转 ──
  const handleItemClick = async (item: NotificationItem) => {
    // 乐观更新：立即从本地未读计数扣除
    if (!item.read) {
      setLocalUnread((prev) => Math.max(0, prev - 1))
      setNotifications((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)),
      )
    }

    // 后台标记已读（不阻塞跳转）
    markAsRead(item.id).catch(() => {
      // 失败回滚：下次打开面板会重新拉取，所以不做额外处理
    })

    // 跳转到关联帖子
    if (item.postId) {
      router.push(`/post/${item.postId}`)
    }
    setOpen(false)
  }

  // ── 全部已读 ──
  const handleMarkAllAsRead = async () => {
    const previousUnread = localUnread
    const previousNotifications = notifications
    setLocalUnread(0)
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    try {
      await markAllAsRead()
    } catch {
      // 失败回滚
      setLocalUnread(previousUnread)
      setNotifications(previousNotifications)
    }
  }

  const hasUnread = localUnread > 0

  // ── 未登录：点击铃铛触发登录 ──
  if (status === "unauthenticated") {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="relative h-10 w-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground"
        aria-label="通知"
        onClick={() => signIn()}
      >
        <Bell size={18} />
      </Button>
    )
  }

  // ── Session 加载中：骨架占位 ──
  if (status === "loading") {
    return <div className="h-10 w-10 animate-pulse rounded-xl bg-muted" />
  }

  // ── 已登录：完整下拉面板 ──
  return (
    <DropdownMenu open={open} onOpenChange={handleOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-10 w-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label={`通知${hasUnread ? `（${localUnread} 条未读）` : ""}`}
        >
          <Bell size={18} />
          {hasUnread && (
            <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-primary" />
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-80 rounded-2xl border-border bg-popover p-0 shadow-2xl"
      >
        {/* ── 头部：标题 + 全部已读按钮 ── */}
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-sm font-semibold text-foreground">
            通知
            {hasUnread && (
              <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                {localUnread}
              </span>
            )}
          </span>
          {hasUnread && (
            <button
              type="button"
              onClick={handleMarkAllAsRead}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <CheckCheck size={13} />
              全部已读
            </button>
          )}
        </div>

        <DropdownMenuSeparator className="m-0" />

        {/* ── 通知列表 ── */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={20} className="animate-spin text-muted-foreground" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Bell size={28} className="mb-3 opacity-30" />
            <p className="text-sm">暂无通知</p>
            <p className="mt-1 text-xs text-muted-foreground/60">
              新的回复和点赞会显示在这里
            </p>
          </div>
        ) : (
          <ScrollArea className="max-h-[360px]">
            <div className="space-y-0.5 p-1.5">
              {notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-accent",
                    !item.read &&
                      "bg-primary/[0.06] hover:bg-primary/[0.10]",
                  )}
                >
                  {/* 类型图标 */}
                  <span
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                      item.type === "comment"
                        ? "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400"
                        : "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400",
                    )}
                  >
                    {item.type === "comment" ? (
                      <MessageSquare size={14} />
                    ) : (
                      <ThumbsUp size={14} />
                    )}
                  </span>

                  {/* 正文 */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-5 w-5 ring-1 ring-border">
                        <AvatarImage
                          src={item.actor.avatarUrl}
                          alt={item.actor.name}
                        />
                        <AvatarFallback className="bg-secondary text-[10px] font-semibold text-secondary-foreground">
                          {item.actor.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate text-[13px] font-medium text-foreground">
                        {item.actor.name}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] leading-snug text-muted-foreground line-clamp-2">
                      {item.message}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground/60">
                      {item.createdAt}
                    </p>
                  </div>

                  {/* 未读小圆点 */}
                  {!item.read && (
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                  )}
                </button>
              ))}
            </div>
          </ScrollArea>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
