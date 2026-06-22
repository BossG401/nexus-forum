"use server"

import { getServerSession } from "next-auth"
import { revalidatePath } from "next/cache"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { createCommentLimiter, checkRateLimit } from "@/lib/rate-limit"

const MAX_COMMENT_LENGTH = 2000

export async function createComment(postId: string, content: string) {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    throw new Error("请先登录后再评论")
  }

  if (!content?.trim()) {
    throw new Error("评论内容不能为空")
  }

  if (content.trim().length > MAX_COMMENT_LENGTH) {
    throw new Error(`评论内容不能超过 ${MAX_COMMENT_LENGTH} 个字符`)
  }

  // 速率限制：每分钟最多 5 条
  await checkRateLimit(createCommentLimiter, session.user.id, "评论")

  // 查帖子，不使用 findUniqueOrThrow 避免抛出原始 Prisma 错误
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { authorId: true, title: true },
  })

  if (!post) {
    throw new Error("帖子不存在")
  }

  const newComment = await prisma.comment.create({
    data: {
      content: content.trim(),
      postId,
      authorId: session.user.id,
    },
  })

  if (post.authorId !== session.user.id) {
    await prisma.notification.create({
      data: {
        type: "COMMENT",
        message: `${session.user.name ?? "未知召唤师"} 评论了你的帖子《${post.title}》`,
        userId: post.authorId,
        actorId: session.user.id,
        postId: postId,
        commentId: newComment.id,
      },
    })
  }

  // Increment comment count on the post
  await prisma.post.update({
    where: { id: postId },
    data: { commentCount: { increment: 1 } },
  })

  revalidatePath(`/post/${postId}`)
}
