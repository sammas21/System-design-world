import { z } from "zod";
import { getChapter } from "@/content";
import { questionsOfChapter, toPublic } from "@/content/questions";
import { CONTENT_VERSION } from "@/server/content-sync";
import { db } from "@/server/db";
import { handler, HttpError, ok, parseBody } from "@/server/http";
import { LIMITS } from "@/server/rate-limit";

const schema = z.object({ chapterId: z.string().max(64) });

// Returns the answer-free offline package for a chapter and records the download.
export const POST = handler({ bucket: "write", limit: LIMITS.write }, async (req, { user }) => {
  const { chapterId } = await parseBody(req, schema);
  const chapter = getChapter(chapterId);
  if (!chapter?.playable) throw new HttpError(404, "chapter_not_found");
  const prisma = await db();
  await prisma.offlineDownload.upsert({
    where: { userId_chapterId: { userId: user!.id, chapterId } },
    create: { userId: user!.id, chapterId, contentVersion: CONTENT_VERSION },
    update: { contentVersion: CONTENT_VERSION, downloadedAt: new Date() },
  });
  return ok({ chapterId, version: CONTENT_VERSION, questions: questionsOfChapter(chapterId).map(toPublic) });
});
