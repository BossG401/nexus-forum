"use server"

import { getServerSession } from "next-auth"
import { revalidatePath } from "next/cache"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function createComment(postId: string, content: string) {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    throw new Error("请先登录后再评论")
  }

  if (!content?.trim()) {
    throw new Error("评论内容不能为空")
  }

  
  // ✅ 先查帖子的作者
const post = await prisma.post.findUniqueOrThrow({
  where: { id: postId },
  select: { authorId: true },
})

// ✅ 创建评论时接收返回值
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
        message: `${session.user.name ?? "未知召唤师"} 评论了你的帖子 `,
        userId: post.authorId,
        actorId: session.user.id,
        postId: postId,
        commentId: newComment.id,

      }
    })
  }
  
  

  // Increment comment count on the post
  await prisma.post.update({
    where: { id: postId },
    data: { commentCount: { increment: 1 } },
  })

  revalidatePath(`/post/${postId}`)
}
