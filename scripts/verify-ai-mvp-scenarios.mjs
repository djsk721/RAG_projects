import { runAiProject } from "../server/aiProjectEngine.ts";

const scenarios = [
  {
    projectType: "career",
    query: "백엔드 직무 지원을 위해 어떤 기술을 보완해야 하나요?",
    profile: "React와 TypeScript 프로젝트 경험은 있으나 서버 배포, DB 설계, 테스트 자동화 경험은 부족합니다.",
  },
  {
    projectType: "policy",
    query: "서울 거주 26세 미취업 청년이 받을 수 있는 월세 또는 저축 지원 정책을 알려 주세요.",
    region: "서울",
    age: "26세",
    income: "중위소득 80% 이하",
    employmentStatus: "미취업",
  },
  {
    projectType: "research",
    query: "RAG 기반 논문 요약 서비스의 핵심 기여와 한계점을 발표용으로 정리해 주세요.",
    documentText: "검색 증강 생성, chunking, embedding, retriever evaluation, citation grounded answer를 비교하는 연구 노트입니다.",
  },
  {
    projectType: "notice",
    query: "이번 장학금 신청 마감일과 제출 서류, 신청 자격, 담당 부서를 알려 주세요.",
  },
];

const results = [];
for (const scenario of scenarios) {
  const started = Date.now();
  const report = await runAiProject(scenario);
  results.push({
    projectType: report.projectType,
    llmUsed: report.llmUsed,
    confidence: report.confidence,
    summaryPreview: report.summary.slice(0, 120),
    recommendationCount: report.recommendations.length,
    actionPlanCount: report.actionPlan.length,
    riskFlagCount: report.riskFlags.length,
    followUpCount: report.sampleFollowUps.length,
    citationCount: report.citations.length,
    domainDetails: report.domainDetails,
    elapsedMs: Date.now() - started,
  });
}

console.log(JSON.stringify(results, null, 2));
