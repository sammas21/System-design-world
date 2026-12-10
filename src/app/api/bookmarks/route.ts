import { z } from "zod";
import { getArticle } from "@/content";
import { db } from "@/server/db";
import { handler, HttpError, ok, parseBody } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";

const schema = z.object({ articleId: z.string().max(64), on: z.boolean() });

export const POST = handler({ bucket: "write", limit: LIMITS.write }, async (req, { user }) => {
  const { articleId, on } = await parseBody(req, schema);
  if (!getArticle(articleId)) throw new HttpError(404, "article_not_found");
  const prisma = await db();
  if (on) await prisma.bookmark.createMany({ data: [{ userId: user!.id, articleId }], skipDuplicates: true });
  else await prisma.bookmark.deleteMany({ where: { userId: user!.id, articleId } });
  return ok({ articleId, on });
});
