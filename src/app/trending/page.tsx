import { Flame } from "lucide-react"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { mapPrismaPost } from "@/lib/mappers"
import { authOptions } from "@/lib/auth"
import { Feed } from "@/components/feed/Feed"

export default async function TrendingPage() {
  const dbPosts = await prisma.post.findMany({
    include: { author: true },
    orderBy: { upvotes: "desc" },
    take: 20,
  })

  const session = await getServerSession(authOptions)
  const postIds = dbPosts.map((p) => p.id)
  const userVotes = session?.user?.id
    ? await prisma.vote.findMany({
        where: {
          userId: session.user.id,
          postId: { in: postIds },
        },
      })
    : []

  const voteMap = new Map(userVotes.map((v) => [v.postId, v.type as "upvote" | "downvote"]))

  const posts = dbPosts.map((p) =>
    mapPrismaPost({ ...p, userVote: voteMap.get(p.id) ?? null }),
  )

  return (
    <div className="max-w-3xl">
      <Feed posts={posts} title="热门讨论" subtitle={`按点赞数排序，共 ${posts.length} 篇`} />
      {posts.length === 0 && (
        <div className="mt-3 rounded-2xl border border-border bg-card p-10 text-center animate-fade-in">
          <Flame size={24} className="mx-auto mb-3 text-primary" />
          <p className="text-base font-semibold text-foreground">暂无热门内容</p>
          <p className="mt-2 text-sm text-muted-foreground">
            随着社区投票，热门讨论将在这里浮现。
          </p>
        </div>
      )}
    </div>
  )
}
