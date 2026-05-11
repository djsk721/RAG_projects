import { describe, expect, it, vi } from "vitest";

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(async () => ({
    id: "mock-follow-up-response",
    created: Date.now(),
    model: "mock",
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content: "후속질문 답변: 제공된 리포트와 근거를 바탕으로 먼저 마감일과 자격 조건을 확인하세요.",
        },
        finish_reason: "stop",
      },
    ],
  })),
}));

import type { TrpcContext } from "./_core/context";
import { appRouter } from "./routers";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("aiProjects.answerFollowUp", () => {
  it("기존 분석 리포트의 1 초과 citation relevance 값을 정규화해 후속질문을 처리한다", async () => {
    const caller = appRouter.createCaller(createPublicContext());

    const result = await caller.aiProjects.answerFollowUp({
      projectType: "notice",
      query: "장학금 신청 마감일과 제출 서류, 신청 자격을 알려 주세요.",
      report: {
        summary: "장학금 공지 분석 요약입니다.",
        recommendations: ["마감일 확인", "제출 서류 준비", "자격 조건 확인"],
        actionPlan: ["공지 원문 확인", "서류 준비", "학과 사무실 문의"],
        riskFlags: ["원문 확인 필요"],
        domainDetails: [
          { label: "마감일·일정", value: "2026년 5월 31일 18시까지" },
          { label: "제출 서류·준비물", value: "신청서, 성적증명서" },
        ],
        citations: [
          {
            title: "사용자 제공 문서",
            source: "사용자 업로드/입력",
            excerpt: "장학금 신청은 2026년 5월 31일까지입니다.",
            relevance: 999,
          },
          {
            title: "장학금 신청 공지 샘플",
            source: "샘플 학과 공지 KB",
            excerpt: "신청서와 성적증명서를 제출해야 합니다.",
            relevance: 6,
          },
        ],
      },
      messages: [{ role: "user", content: "제가 먼저 확인해야 할 탈락 조건만 알려 주세요." }],
    });

    expect(result.answer).toContain("후속질문 답변");
    expect(result.citations.length).toBeGreaterThan(0);
    expect(result.citations.every(citation => citation.relevance >= 0 && citation.relevance <= 1)).toBe(true);
  });
});
