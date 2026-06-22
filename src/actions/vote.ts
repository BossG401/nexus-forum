"use server"

import { getServerSession } from "next-auth"
import { revalidatePath } from "next/cache"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { voteLimiter, checkRateLimit } from "@/lib/rate-limit"

export type VoteResult = {
  upvotes: number
  downvotes: number
  userVote: "upvote" | "downvote" | null
}

export async function votePost(postId: string, type: "upvote" | "downvote"): Promise<VoteResult> {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    throw new Error("请先登录后再投票")
  }

  const userId = session.user.id

  // 速率限制：每分钟最多 20 次
  await checkRateLimit(voteLimiter, userId, "投票")

  // ── 事务：Vote 写入 + Post 计数更新原子化 ──
  // 计数用 { increment } 让数据库做算术（UPDATE 取行锁串行化），避免读-改-写
  // 在 READ COMMITTED 下的丢失更新。update 返回更新后的行，作为准确返回值。
  const result = await prisma.$transaction(async (tx) => {
    // 1. 读取现有投票（决定 delta）+ 帖子作者（仅通知判定需要 authorId）
    const existing = await tx.vote.findUnique({
      where: { userId_postId: { userId, postId } },
    })
    const post = await tx.post.findUniqueOrThrow({
      where: { id: postId },
      select: { authorId: true },
    })

    let upDelta = 0
    let downDelta = 0
    let userVote: "upvote" | "downvote" | null = null

    // 2. 执行投票操作（事务内写入 Vote，并计算计数增量）
    if (existing) {
      if (existing.type === type) {
        // 取消投票
        await tx.vote.delete({ where: { id: existing.id } })
        if (type === "upvote") upDelta = -1
        else downDelta = -1
        userVote = null
      } else {
        // 切换投票方向
        await tx.vote.update({
          where: { id: existing.id },
          data: { type },
        })
        if (type === "upvote") {
          upDelta = 1
          downDelta = -1
        } else {
          downDelta = 1
          upDelta = -1
        }
        userVote = type
      }
    } else {
      // 新投票
      await tx.vote.create({
        data: { type, userId, postId },
      })
      if (type === "upvote") upDelta = 1
      else downDelta = 1
      userVote = type
    }

    // 3. 原子增量更新计数（DB 行锁保证并发不丢失）
    const updated = await tx.post.update({
      where: { id: postId },
      data: {
        upvotes: { increment: upDelta },
        downvotes: { increment: downDelta },
      },
      select: { upvotes: true, downvotes: true },
    })

    // 4. 通知：仅新投票时发送，且不给自己发
    if (existing === null && post.authorId !== userId) {
      const voteLabel = type === "upvote" ? "赞了你的帖子" : "踩了你的帖子"
      await tx.notification.create({
        data: {
          type: "VOTE",
          message: `${session.user.name ?? "未知召唤师"} ${voteLabel}`,
          userId: post.authorId,
          actorId: userId,
          postId,
        },
      })
    }

    return { upvotes: updated.upvotes, downvotes: updated.downvotes, userVote }
  })

  revalidatePath("/")
  revalidatePath(`/post/${postId}`)

  return {
    upvotes: result.upvotes,
    downvotes: result.downvotes,
    userVote: result.userVote,
  }
}
