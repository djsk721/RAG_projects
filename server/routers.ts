import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { answerAiProjectFollowUp, retrieveEvidence, runAiProject } from "./aiProjectEngine";
import { enrichAiProjectInput } from "./contentIngestion";

const aiProjectInputSchema = z.object({
  projectType: z.enum(["career", "policy", "research", "notice"]),
  query: z.string().min(6, "질문은 최소 6자 이상 입력해 주세요.").max(1200),
  profile: z.string().max(2000).optional(),
  region: z.string().max(120).optional(),
  age: z.string().max(40).optional(),
  income: z.string().max(120).optional(),
  employmentStatus: z.string().max(120).optional(),
  documentText: z.string().max(5000).optional(),
  sourceUrl: z.string().url("분석할 공지사항 URL 형식이 올바르지 않습니다.").max(2000).optional(),
  uploadedPdf: z
    .object({
      fileName: z.string().min(1).max(240),
      mimeType: z.string().min(1).max(120),
      sizeBytes: z.number().int().positive().max(8 * 1024 * 1024),
      base64Data: z.string().min(20).max(12 * 1024 * 1024),
    })
    .optional(),
});

const normalizeReportRelevance = (value: unknown) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  if (parsed <= 0) return 0;
  if (parsed <= 1) return Number(parsed.toFixed(3));
  return Number((parsed / (parsed + 1)).toFixed(3));
};

const aiProjectReportContextSchema = z.object({
  summary: z.string().max(4000),
  recommendations: z.array(z.string().max(1000)).max(12),
  actionPlan: z.array(z.string().max(1000)).max(12),
  riskFlags: z.array(z.string().max(1000)).max(12),
  domainDetails: z
    .array(
      z.object({
        label: z.string().max(120),
        value: z.string().max(1200),
      }),
    )
    .max(12),
  citations: z
    .array(
      z.object({
        title: z.string().max(240),
        source: z.string().max(240),
        excerpt: z.string().max(1600),
        relevance: z.preprocess(normalizeReportRelevance, z.number().min(0).max(1)),
      }),
    )
    .max(8),
});

const aiProjectFollowUpInputSchema = aiProjectInputSchema.extend({
  report: aiProjectReportContextSchema.optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(4000),
      }),
    )
    .min(1, "후속질문을 입력해 주세요.")
    .max(12),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  aiProjects: router({
    previewEvidence: publicProcedure.input(aiProjectInputSchema).query(async ({ input }) => retrieveEvidence(await enrichAiProjectInput(input))),
    analyze: publicProcedure.input(aiProjectInputSchema).mutation(async ({ input }) => runAiProject(await enrichAiProjectInput(input))),
    answerFollowUp: publicProcedure.input(aiProjectFollowUpInputSchema).mutation(async ({ input }) => {
      const enrichedInput = await enrichAiProjectInput(input);
      return answerAiProjectFollowUp({
        ...enrichedInput,
        report: input.report,
        messages: input.messages,
      });
    }),
  }),
});

export type AppRouter = typeof appRouter;
