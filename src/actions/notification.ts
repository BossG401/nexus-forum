"use server"

import { getServerSession } from "next-auth"
import { revalidatePath } from "next/cache"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { mapPrismaNotification } from "@/lib/mappers"
import type { NotificationItem } from "@/lib/types"

const PAGE_SIZE = 20

// ── 获取未读数量（纯读，不需要 revalidatePath）──
export async function getUnreadCount(): Promise<number> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return 0

  return prisma.notification.count({
    where: {
      userId: session.user.id,
      read: false,
    },
  })
}

// ── 获取通知列表（纯读）──
export async function getNotifications(): Promise<NotificationItem[]> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return []

  const notifications = await prisma.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: PAGE_SIZE,
    select: {
      id: true,
      type: true,
      message: true,
      read: true,
      createdAt: true,
      postId: true,
      actor: {
        select: {
          name: true,
          image: true,
          lolRank: true,
        },
      },
    },
  })

  return notifications.map(mapPrismaNotification)
}

// ── 标记单条已读（需 revalidate 让 Navbar 徽章刷新）──
export async function markAsRead(notificationId: string): Promise<void> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    throw new Error("请先登录后再操作")
  }

  await prisma.notification.update({
    where: { id: notificationId, userId: session.user.id },
    data: { read: true },
  })

  revalidatePath("/")
}

// ── 全部标记已读 ──
export async function markAllAsRead(): Promise<void> {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    throw new Error("请先登录后再操作")
  }

  await prisma.notification.updateMany({
    where: {
      userId: session.user.id,
      read: false,
    },
    data: { read: true },
  })

  revalidatePath("/")
}
