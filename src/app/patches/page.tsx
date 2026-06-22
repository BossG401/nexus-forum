import { ScrollText } from "lucide-react"
import { getServerSession } from "next-auth"
import { prisma } from "@/lib/prisma"
import { mapPrismaPost } from "@/lib/mappers"
import { authOptions } from "@/lib/auth"
import { Feed } from "@/components/feed/Feed"

export default async function PatchesPage() {
  const dbPosts = await prisma.post.findMany({
    where: { tag: "#PatchNotes" },
    include: { author: true },
    orderBy: { createdAt: "desc" },
    take: 50,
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
      <Feed posts={posts} activeCategory="patch-notes" />
      {posts.length === 0 && (
        <div className="mt-3 rounded-2xl border border-border bg-card p-10 text-center animate-fade-in">
          <ScrollText size={24} className="mx-auto mb-3 text-primary" />
          <p className="text-base font-semibold text-foreground">暂无版本公告</p>
          <p className="mt-2 text-sm text-muted-foreground">
            详细的版本解读和版本环境分析将显示在这里。
          </p>
        </div>
      )}
    </div>
  )
}
