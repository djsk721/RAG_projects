import { describe, expect, it, vi } from "vitest";

vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(async (request: { response_format?: unknown }) => ({
    id: "mock-response",
    created: Date.now(),
    model: "mock",
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content: request.response_format
            ? JSON.stringify({
                summary: "근거 문서를 바탕으로 사용자의 요구를 분석했습니다.",
                recommendations: ["추천 1", "추천 2", "추천 3"],
                action_plan: ["실행 1", "실행 2", "실행 3"],
                risk_flags: ["주의 1", "주의 2"],
                confidence: 0.83,
                sample_follow_ups: ["추가 질문 1", "추가 질문 2"],
              })
            : "후속질문 답변: 초기 분석 근거와 사용자의 최근 질문을 함께 검토해 실행 순서를 제안합니다.",
        },
        finish_reason: "stop",
      },
    ],
  })),
}));

import { answerAiProjectFollowUp, retrieveEvidence, runAiProject, type AiProjectType } from "./aiProjectEngine";

const scenarioByType: Record<AiProjectType, { query: string; profile?: string; region?: string; age?: string; income?: string; employmentStatus?: string; documentText?: string }> = {
  career: {
    query: "백엔드 직무 지원을 위해 어떤 기술을 보완해야 하나요?",
    profile: "React 프로젝트 경험은 있으나 서버 배포 경험은 부족합니다.",
  },
  policy: {
    query: "서울 거주 26세 미취업 청년이 받을 수 있는 주거 정책을 알려 주세요.",
    region: "서울",
    age: "26세",
    income: "중위소득 80% 이하",
    employmentStatus: "미취업",
  },
  research: {
    query: "RAG 논문의 핵심 기여와 한계점을 세미나 발표용으로 정리해 주세요.",
    documentText: "검색 증강 생성 모델의 chunking, embedding, retriever 평가를 비교하는 논문 메모",
  },
  notice: {
    query: "장학금 신청 마감일과 제출 서류, 신청 자격을 알려 주세요.",
  },
};

describe("aiProjectEngine", () => {
  it("프로젝트 유형에 맞는 근거 문서를 검색한다", () => {
    const evidence = retrieveEvidence({
      projectType: "notice",
      query: "장학금 신청 마감일과 제출 서류를 알려 주세요.",
    });

    expect(evidence.length).toBeGreaterThan(0);
    expect(evidence[0]?.projectType).toBe("notice");
    expect(evidence[0]?.title).toContain("장학금");
  });

  it("LLM 구조화 응답과 검색 근거를 합쳐 리포트를 반환한다", async () => {
    const report = await runAiProject({
      projectType: "career",
      ...scenarioByType.career,
    });

    expect(report.llmUsed).toBe(true);
    expect(report.confidence).toBe(0.83);
    expect(report.recommendations).toHaveLength(3);
    expect(report.domainDetails.length).toBeGreaterThanOrEqual(4);
    expect(report.citations.length).toBeGreaterThan(0);
    expect(report.citations.every(citation => citation.relevance >= 0 && citation.relevance <= 1)).toBe(true);
    expect(report.citations[0]?.projectType).toBeUndefined();
  });

  it("네 프로젝트 모두 실제 분석 리포트 구조를 반환한다", async () => {
    for (const projectType of Object.keys(scenarioByType) as AiProjectType[]) {
      const report = await runAiProject({
        projectType,
        ...scenarioByType[projectType],
      });

      expect(report.projectType).toBe(projectType);
      expect(report.summary).toContain("근거 문서");
      expect(report.domainDetails).toHaveLength(4);
      expect(report.citations.length).toBeGreaterThan(0);
      expect(report.citations.every(citation => citation.relevance >= 0 && citation.relevance <= 1)).toBe(true);
    }
  });

  it("공지사항 QA는 마감일·제출서류·담당부서·신청자격을 구조화한다", async () => {
    const report = await runAiProject({
      projectType: "notice",
      ...scenarioByType.notice,
    });

    const detailMap = new Map(report.domainDetails.map(detail => [detail.label, detail.value]));

    expect(detailMap.get("마감일·일정")).toContain("2026년 5월 31일");
    expect(detailMap.get("제출 서류·준비물")).toContain("신청서");
    expect(detailMap.get("담당 부서·제출처")).toContain("학과 사무실");
    expect(detailMap.get("신청 자격")).toContain("직전 학기");
  });

  it("초기 분석 리포트와 대화 맥락을 바탕으로 후속질문 답변을 반환한다", async () => {
    const report = await runAiProject({
      projectType: "notice",
      ...scenarioByType.notice,
    });

    const answer = await answerAiProjectFollowUp({
      projectType: "notice",
      ...scenarioByType.notice,
      report,
      messages: [
        { role: "user", content: "제가 먼저 확인해야 할 탈락 조건만 알려 주세요." },
      ],
    });

    expect(answer.answer).toContain("후속질문 답변");
    expect(answer.llmUsed).toBe(true);
    expect(answer.citations.length).toBeGreaterThan(0);
    expect(answer.suggestedFollowUps.length).toBeGreaterThan(0);
  });
});
