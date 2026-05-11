import { invokeLLM } from "./_core/llm";

export type AiProjectType = "career" | "policy" | "research" | "notice";

export type AiProjectInput = {
  projectType: AiProjectType;
  query: string;
  profile?: string;
  region?: string;
  age?: string;
  income?: string;
  employmentStatus?: string;
  documentText?: string;
  uploadedSourceLabel?: string;
  uploadedSourceUrl?: string;
};

export type EvidenceChunk = {
  id: string;
  projectType: AiProjectType;
  title: string;
  source: string;
  excerpt: string;
  tags: string[];
  relevance?: number;
};

export type ProjectDetail = {
  label: string;
  value: string;
};

export type AiProjectReport = {
  projectType: AiProjectType;
  summary: string;
  recommendations: string[];
  actionPlan: string[];
  riskFlags: string[];
  confidence: number;
  sampleFollowUps: string[];
  domainDetails: ProjectDetail[];
  citations: Array<{
    title: string;
    source: string;
    excerpt: string;
    relevance: number;
  }>;
  llmUsed: boolean;
  generatedAt: number;
};

export type AiProjectChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AiProjectFollowUpInput = AiProjectInput & {
  report?: Pick<AiProjectReport, "summary" | "recommendations" | "actionPlan" | "riskFlags" | "domainDetails" | "citations">;
  messages: AiProjectChatMessage[];
};

export type AiProjectFollowUpAnswer = {
  answer: string;
  suggestedFollowUps: string[];
  citations: AiProjectReport["citations"];
  llmUsed: boolean;
  generatedAt: number;
};

const projectLabels: Record<AiProjectType, string> = {
  career: "AI 커리어 로드맵 및 채용 공고 분석",
  policy: "AI 맞춤형 정책 수혜 및 복지 탐색",
  research: "AI 논문 요약 및 연구 동향 분석",
  notice: "AI 공지사항 QA 및 일정 추적",
};

const knowledgeBase: EvidenceChunk[] = [
  {
    id: "career-backend-01",
    projectType: "career",
    title: "백엔드 주니어 채용 공고 요구사항 묶음",
    source: "샘플 채용 공고 KB",
    excerpt:
      "백엔드 주니어 채용 공고에서는 REST API 설계, 관계형 데이터베이스 모델링, SQL 최적화, Git 협업, 클라우드 배포 경험이 반복적으로 요구된다. Java Spring 또는 Node.js Express 중 하나의 프레임워크 경험과 테스트 코드 작성 경험은 우대 항목으로 분류된다.",
    tags: ["백엔드", "REST", "SQL", "Spring", "Node", "테스트", "배포"],
  },
  {
    id: "career-data-02",
    projectType: "career",
    title: "데이터 분석 직무 공통 역량",
    source: "샘플 직무 역량 KB",
    excerpt:
      "데이터 분석 직무는 Python 기반 전처리, SQL 질의, 통계적 가설 검정, 대시보드 작성, 비즈니스 문제 정의 역량을 중시한다. 포트폴리오에서는 분석 목표, 데이터 출처, 지표 정의, 시각화, 의사결정 제안이 명확해야 한다.",
    tags: ["데이터", "Python", "SQL", "통계", "대시보드", "포트폴리오"],
  },
  {
    id: "career-roadmap-03",
    projectType: "career",
    title: "4주 취업 준비 로드맵 템플릿",
    source: "커리어 코칭 운영 문서",
    excerpt:
      "1주는 공고 분석과 이력서 핵심 문장 정리, 2주는 부족 기술 보강과 작은 실습 과제, 3주는 포트폴리오 문서화와 GitHub 정리, 4주는 면접 질문 리허설과 지원 직무별 자기소개 조정에 배정한다.",
    tags: ["로드맵", "이력서", "포트폴리오", "면접", "학습 계획"],
  },
  {
    id: "policy-youth-01",
    projectType: "policy",
    title: "청년 월세·주거 지원 자격 요약",
    source: "샘플 정책 공고 KB",
    excerpt:
      "청년 주거 지원은 일반적으로 연령, 거주 지역, 소득 구간, 무주택 여부, 임대차 계약 여부를 핵심 조건으로 본다. 신청자는 주민등록등본, 임대차계약서, 소득 증빙, 통장 사본 등을 요구받을 수 있다.",
    tags: ["청년", "월세", "주거", "소득", "무주택", "임대차"],
  },
  {
    id: "policy-employment-02",
    projectType: "policy",
    title: "미취업 청년 취업 지원 정책 구조",
    source: "샘플 고용 정책 KB",
    excerpt:
      "미취업 청년 대상 취업 지원은 구직 상태 확인, 참여 제한 이력, 교육·상담 참여 가능 여부, 지역별 모집 기간을 확인한다. 정책별로 중복 수혜 제한과 소득 기준이 다르므로 신청 전 제외 조건 확인이 필요하다.",
    tags: ["미취업", "청년", "구직", "교육", "상담", "중복 수혜"],
  },
  {
    id: "policy-smallbiz-03",
    projectType: "policy",
    title: "소상공인 디지털 전환 지원 요건",
    source: "샘플 지자체 사업 공고 KB",
    excerpt:
      "소상공인 지원 사업은 사업자등록 여부, 업력, 매출 규모, 사업장 소재지, 세금 체납 여부를 확인한다. 선정 후에는 공급가액 증빙, 결과 보고서, 사업비 정산 자료 제출이 요구될 수 있다.",
    tags: ["소상공인", "디지털", "사업자", "매출", "정산"],
  },
  {
    id: "research-rag-01",
    projectType: "research",
    title: "RAG 논문 요약 관찰 포인트",
    source: "샘플 연구 리뷰 KB",
    excerpt:
      "RAG 연구를 요약할 때는 검색 대상 지식베이스, chunking 전략, embedding 모델, retriever 평가 지표, generator의 근거 활용 방식, hallucination 감소 효과를 분리해 정리해야 한다.",
    tags: ["RAG", "chunking", "embedding", "retriever", "hallucination"],
  },
  {
    id: "research-method-02",
    projectType: "research",
    title: "논문 세미나 발표 구조",
    source: "연구실 세미나 운영 KB",
    excerpt:
      "논문 발표는 문제 정의, 기존 연구의 한계, 제안 방법, 실험 설정, 핵심 결과, 한계점, 후속 연구 질문 순서로 구성하면 청중이 기여와 약점을 빠르게 이해할 수 있다.",
    tags: ["논문", "세미나", "방법론", "실험", "한계점", "후속 연구"],
  },
  {
    id: "research-eval-03",
    projectType: "research",
    title: "AI 모델 평가 체크리스트",
    source: "샘플 방법론 평가 KB",
    excerpt:
      "AI 모델 논문은 데이터셋 구성, 베이스라인 선정, ablation study, 정량 지표, 오류 분석, 재현 가능성, 윤리·편향 고려 여부를 함께 검토해야 한다.",
    tags: ["평가", "베이스라인", "ablation", "오류 분석", "재현성"],
  },
  {
    id: "notice-scholarship-01",
    projectType: "notice",
    title: "장학금 신청 공지 샘플",
    source: "샘플 학과 공지 KB",
    excerpt:
      "2026학년도 1학기 AI융합 장학금 신청은 2026년 5월 31일 18시까지 접수한다. 신청 대상은 직전 학기 12학점 이상 이수 및 평점 3.0 이상 학생이며, 신청서, 성적증명서, 개인정보 동의서를 학과 사무실로 제출해야 한다.",
    tags: ["장학금", "신청", "마감", "성적", "서류", "학과 사무실"],
  },
  {
    id: "notice-internship-02",
    projectType: "notice",
    title: "현장실습 모집 공지 샘플",
    source: "샘플 대학 공지 KB",
    excerpt:
      "하계 현장실습 참여 신청은 2026년 6월 7일까지 온라인 포털에서 진행한다. 참여자는 이력서, 자기소개서, 보험 가입 동의서를 업로드해야 하며, 선발 결과는 6월 14일 학과 홈페이지에 공지된다.",
    tags: ["현장실습", "하계", "포털", "이력서", "자기소개서", "선발 결과"],
  },
  {
    id: "notice-seminar-03",
    projectType: "notice",
    title: "특강 및 세미나 안내 샘플",
    source: "샘플 기관 알림 KB",
    excerpt:
      "생성형 AI 활용 특강은 2026년 5월 22일 14시 공학관 302호에서 열린다. 사전 신청자는 노트북을 지참해야 하며, 문의는 교육혁신센터로 한다.",
    tags: ["특강", "세미나", "생성형 AI", "장소", "노트북", "문의"],
  },
];

const tokenize = (text: string) =>
  text
    .toLowerCase()
    .split(/[^0-9A-Za-z가-힣]+/)
    .map(token => token.trim())
    .filter(token => token.length >= 2);

export function retrieveEvidence(input: AiProjectInput, limit = 3) {
  const queryText = [
    input.query,
    input.profile,
    input.region,
    input.age,
    input.income,
    input.employmentStatus,
    input.documentText,
  ]
    .filter(Boolean)
    .join(" ");
  const queryTokens = new Set(tokenize(queryText));
  const userEvidence: EvidenceChunk[] = input.documentText?.trim()
    ? [
        {
          id: "user-provided-document",
          projectType: input.projectType,
          title: input.uploadedSourceLabel ?? "사용자 제공 문서",
          source: input.uploadedSourceUrl ?? "사용자 업로드/입력",
          excerpt: input.documentText.replace(/\s+/g, " ").trim().slice(0, 900),
          tags: ["사용자 제공", "업로드 문서", "실시간 입력"],
          relevance: 999,
        },
      ]
    : [];

  const staticEvidence = knowledgeBase
    .filter(chunk => chunk.projectType === input.projectType)
    .map(chunk => {
      const haystack = tokenize(`${chunk.title} ${chunk.excerpt} ${chunk.tags.join(" ")}`);
      const hitCount = haystack.reduce((score, token) => score + (queryTokens.has(token) ? 1 : 0), 0);
      const tagHits = chunk.tags.reduce((score, tag) => score + (queryText.includes(tag) ? 2 : 0), 0);
      return { ...chunk, relevance: hitCount + tagHits + 1 };
    })
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, Math.max(limit - userEvidence.length, 0));

  return [...userEvidence, ...staticEvidence];
}

const reportSchema = {
  type: "object",
  properties: {
    summary: { type: "string" },
    recommendations: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 6 },
    action_plan: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 6 },
    risk_flags: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 5 },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    sample_follow_ups: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 4 },
  },
  required: ["summary", "recommendations", "action_plan", "risk_flags", "confidence", "sample_follow_ups"],
  additionalProperties: false,
};

type LlmReportPayload = {
  summary?: unknown;
  recommendations?: unknown;
  action_plan?: unknown;
  risk_flags?: unknown;
  confidence?: unknown;
  sample_follow_ups?: unknown;
};

const toStringArray = (value: unknown, fallback: string[]) => {
  if (!Array.isArray(value)) return fallback;
  const normalized = value.map(item => String(item)).filter(Boolean);
  return normalized.length > 0 ? normalized : fallback;
};

const toConfidence = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  if (Number.isFinite(parsed)) return Math.max(0, Math.min(1, parsed));
  return fallback;
};

const parseLlmContent = (content: unknown) => {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map(part => (typeof part === "object" && part && "text" in part ? String((part as { text: unknown }).text) : ""))
      .join("\n");
  }
  return "";
};

const firstMatch = (text: string, regex: RegExp, fallback: string) => text.match(regex)?.[0] ?? fallback;

const includedItems = (text: string, candidates: string[], fallback: string) => {
  const items = candidates.filter(candidate => text.includes(candidate));
  return items.length > 0 ? items.join(", ") : fallback;
};

function buildDomainDetails(input: AiProjectInput, evidence: ReturnType<typeof retrieveEvidence>): ProjectDetail[] {
  const evidenceText = `${input.query} ${input.profile ?? ""} ${input.region ?? ""} ${input.age ?? ""} ${input.income ?? ""} ${input.employmentStatus ?? ""} ${input.documentText ?? ""} ${evidence.map(chunk => chunk.excerpt).join(" ")}`;

  if (input.projectType === "notice") {
    const deadline = firstMatch(evidenceText, /20\d{2}년\s*\d{1,2}월\s*\d{1,2}일(?:\s*\d{1,2}시)?(?:까지)?|\d{1,2}월\s*\d{1,2}일(?:\s*\d{1,2}시)?(?:까지)?/, "검색 근거에서 명확한 마감일을 찾지 못했습니다.");
    const documents = includedItems(evidenceText, ["신청서", "성적증명서", "개인정보 동의서", "이력서", "자기소개서", "보험 가입 동의서", "노트북"], "원문 공지 또는 첨부 파일 확인이 필요합니다.");
    const department = includedItems(evidenceText, ["학과 사무실", "온라인 포털", "교육혁신센터", "학과 홈페이지", "공학관 302호"], "담당 부서가 근거에 명시되지 않았습니다.");
    const eligibility = firstMatch(evidenceText, /신청 대상은[^.]+|참여자는[^.]+|사전 신청자는[^.]+/, "자격 조건은 공지 원문 기준으로 추가 확인이 필요합니다.");

    return [
      { label: "마감일·일정", value: deadline },
      { label: "제출 서류·준비물", value: documents },
      { label: "담당 부서·제출처", value: department },
      { label: "신청 자격", value: eligibility },
    ];
  }

  if (input.projectType === "career") {
    return [
      { label: "목표 직무", value: input.query.includes("백엔드") || evidenceText.includes("백엔드") ? "주니어 백엔드 개발자" : "입력 프로필 기반 직무 후보" },
      { label: "우선 보강 역량", value: includedItems(evidenceText, ["REST", "SQL", "Spring", "Node", "테스트", "배포", "Python", "대시보드"], "채용 공고별 핵심 기술을 추가 확인해야 합니다.") },
      { label: "포트폴리오 보완", value: includedItems(evidenceText, ["GitHub", "포트폴리오", "문서화", "배포", "테스트 코드"], "프로젝트 결과와 의사결정 과정을 문서화하는 항목이 필요합니다.") },
      { label: "면접 대비 축", value: "기술 선택 이유, API 설계, 데이터베이스 모델링, 협업 경험을 질문 세트로 변환합니다." },
    ];
  }

  if (input.projectType === "policy") {
    return [
      { label: "조건 매칭", value: includedItems(evidenceText, ["청년", "서울", "미취업", "소득", "무주택", "임대차", "소상공인"], "연령, 지역, 소득, 고용 상태를 더 구체화해야 합니다.") },
      { label: "준비 서류", value: includedItems(evidenceText, ["주민등록등본", "임대차계약서", "소득 증빙", "통장 사본", "사업자등록", "결과 보고서"], "정책별 원문에서 필수 서류를 재확인해야 합니다.") },
      { label: "탈락·주의 조건", value: includedItems(evidenceText, ["중복 수혜", "소득 기준", "참여 제한", "세금 체납"], "정책별 제외 조건이 서로 다를 수 있습니다.") },
      { label: "다음 행동", value: "관할 지자체 또는 정부24·보조금24 원문에서 모집 기간과 중복 수혜 제한을 확인합니다." },
    ];
  }

  return [
    { label: "요약 프레임", value: "문제 정의, 기존 연구 한계, 제안 방법, 실험 설정, 핵심 결과, 한계점 순서로 정리합니다." },
    { label: "방법론 체크", value: includedItems(evidenceText, ["chunking", "embedding", "retriever", "generator", "ablation", "베이스라인"], "논문 원문에서 모델 구성과 평가 설정을 추가로 추출해야 합니다.") },
    { label: "평가 관점", value: includedItems(evidenceText, ["데이터셋", "정량 지표", "오류 분석", "재현 가능성", "윤리", "편향"], "실험 지표와 오류 분석을 별도 표로 분리하면 좋습니다.") },
    { label: "세미나 산출물", value: "차별점 3개, 한계점 2개, 후속 연구 질문 3개를 발표 슬라이드용으로 전환합니다." },
  ];
}

function buildPrompt(input: AiProjectInput, evidence: ReturnType<typeof retrieveEvidence>) {
  const context = evidence
    .map((chunk, index) => `[근거 ${index + 1}] ${chunk.title} / ${chunk.source}\n${chunk.excerpt}`)
    .join("\n\n");

  return `프로젝트: ${projectLabels[input.projectType]}\n사용자 질문: ${input.query}\n사용자 프로필: ${input.profile || "미제공"}\n지역: ${input.region || "미제공"}\n나이: ${input.age || "미제공"}\n소득/상태: ${[input.income, input.employmentStatus].filter(Boolean).join(" / ") || "미제공"}\n사용자 제공 문서 또는 메모: ${input.documentText || "미제공"}\n\n검색된 근거:\n${context}\n\n역할: 당신은 위 프로젝트의 실제 MVP 서버에서 동작하는 AI 분석가입니다. 검색된 근거를 우선 사용하고, 근거에 없는 내용은 추정이라고 표시하세요. 사용자가 바로 실행할 수 있는 한국어 리포트를 작성하세요.`;
}

function normalizeCitationRelevance(value: unknown) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0;
  if (parsed <= 0) return 0;
  if (parsed <= 1) return Number(parsed.toFixed(3));
  return Number((parsed / (parsed + 1)).toFixed(3));
}

function toCitationPayload(evidence: ReturnType<typeof retrieveEvidence>) {
  return evidence.map(chunk => ({
    title: chunk.title,
    source: chunk.source,
    excerpt: chunk.excerpt,
    relevance: normalizeCitationRelevance(chunk.relevance ?? 1),
  }));
}

function fallbackReport(input: AiProjectInput, evidence: ReturnType<typeof retrieveEvidence>): AiProjectReport {
  const first = evidence[0];
  return {
    projectType: input.projectType,
    summary: `${projectLabels[input.projectType]} 데모가 입력 내용과 가장 가까운 근거로 “${first?.title ?? "샘플 지식베이스"}”를 찾았습니다. 현재 응답은 LLM 호출 실패 시 제공되는 근거 기반 백업 리포트입니다.`,
    recommendations: evidence.map(chunk => `${chunk.title}의 조건을 우선 확인하세요: ${chunk.excerpt.slice(0, 88)}...`),
    actionPlan: [
      "입력한 질문과 프로필을 더 구체화합니다.",
      "상위 근거 문서의 조건과 제외 항목을 체크합니다.",
      "필요 서류, 학습 과제, 후속 질문을 한 번 더 정리합니다.",
    ],
    riskFlags: ["샘플 지식베이스 기반 결과이므로 실제 원문 확인이 필요합니다.", "개인정보와 민감 정보는 입력하지 않는 방식으로 운영해야 합니다."],
    confidence: 0.58,
    sampleFollowUps: ["근거 문서별로 내가 충족하지 못한 조건만 다시 정리해 주세요.", "다음 2주 동안 실행할 체크리스트로 바꿔 주세요."],
    domainDetails: buildDomainDetails(input, evidence),
    citations: toCitationPayload(evidence),
    llmUsed: false,
    generatedAt: Date.now(),
  };
}

export async function runAiProject(input: AiProjectInput): Promise<AiProjectReport> {
  const evidence = retrieveEvidence(input);

  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content:
            "당신은 RAG 기반 한국어 AI 서비스의 MVP 분석 엔진입니다. 반드시 제공된 근거를 사용하고, 실행 가능한 결과를 JSON으로만 반환합니다.",
        },
        { role: "user", content: buildPrompt(input, evidence) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "ai_project_report",
          strict: true,
          schema: reportSchema,
        },
      },
    });

    const raw = parseLlmContent(response.choices[0]?.message.content);
    const parsed = JSON.parse(raw) as LlmReportPayload;

    return {
      projectType: input.projectType,
      summary: String(parsed.summary || "입력 내용을 근거 문서와 비교해 분석했습니다."),
      recommendations: toStringArray(parsed.recommendations, evidence.map(chunk => chunk.title)),
      actionPlan: toStringArray(parsed.action_plan, ["상위 근거를 확인합니다.", "필요 정보를 보완합니다.", "실행 체크리스트를 작성합니다."]),
      riskFlags: toStringArray(parsed.risk_flags, ["원문 확인이 필요합니다.", "개인 상황에 따라 결과가 달라질 수 있습니다."]),
      confidence: toConfidence(parsed.confidence, 0.72),
      sampleFollowUps: toStringArray(parsed.sample_follow_ups, ["근거별 세부 조건을 더 설명해 주세요.", "실행 순서를 다시 정리해 주세요."]),
      domainDetails: buildDomainDetails(input, evidence),
      citations: toCitationPayload(evidence),
      llmUsed: true,
      generatedAt: Date.now(),
    };
  } catch (error) {
    console.error("[AI Project] LLM report generation failed", error);
    return fallbackReport(input, evidence);
  }
}

function buildFollowUpPrompt(input: AiProjectFollowUpInput, evidence: ReturnType<typeof retrieveEvidence>) {
  const latestQuestion = input.messages.at(-1)?.content ?? input.query;
  const conversation = input.messages
    .slice(-8)
    .map(message => `${message.role === "user" ? "사용자" : "AI"}: ${message.content}`)
    .join("\n");
  const reportContext = input.report
    ? [
        `초기 분석 요약: ${input.report.summary}`,
        `추천: ${input.report.recommendations.join(" / ")}`,
        `실행 계획: ${input.report.actionPlan.join(" / ")}`,
        `주의 사항: ${input.report.riskFlags.join(" / ")}`,
        `세부 항목: ${input.report.domainDetails.map(detail => `${detail.label}: ${detail.value}`).join(" / ")}`,
      ].join("\n")
    : "초기 분석 리포트가 제공되지 않았습니다.";
  const citationContext = evidence
    .map((chunk, index) => `[근거 ${index + 1}] ${chunk.title} / ${chunk.source}\n${chunk.excerpt}`)
    .join("\n\n");

  return `프로젝트: ${projectLabels[input.projectType]}\n초기 질문: ${input.query}\n최근 후속질문: ${latestQuestion}\n사용자 프로필: ${input.profile || "미제공"}\n지역: ${input.region || "미제공"}\n나이: ${input.age || "미제공"}\n소득/상태: ${[input.income, input.employmentStatus].filter(Boolean).join(" / ") || "미제공"}\n사용자 제공 문서 또는 메모: ${input.documentText || "미제공"}\n\n초기 분석 리포트:\n${reportContext}\n\n대화 맥락:\n${conversation}\n\n검색된 근거:\n${citationContext}\n\n답변 지침: 한국어로 답하세요. 초기 분석 리포트와 근거 문서에 기반해 후속질문에 직접 답하고, 원문에 없는 내용은 추정이라고 표시하세요. 답변은 3~6개 짧은 단락 또는 체크리스트 중심으로 작성하세요. 마지막에는 사용자가 바로 수행할 다음 행동 1개를 포함하세요.`;
}

function fallbackFollowUpAnswer(input: AiProjectFollowUpInput, evidence: ReturnType<typeof retrieveEvidence>): AiProjectFollowUpAnswer {
  const latestQuestion = input.messages.at(-1)?.content ?? input.query;
  const firstEvidence = evidence[0];
  return {
    answer: `질문 “${latestQuestion}”에 대해 현재 서버는 근거 기반 백업 답변을 제공합니다. 초기 분석 요약과 가장 가까운 근거는 “${firstEvidence?.title ?? "샘플 지식베이스"}”입니다. 먼저 이 근거의 조건을 확인한 뒤, 사용자 프로필과 맞지 않는 제외 조건을 표시하는 방식으로 판단하는 것이 안전합니다.\n\n다음 행동: 위 근거에서 마감일, 자격 조건, 제출 서류, 부족 역량처럼 실행 여부를 결정하는 항목을 한 줄 체크리스트로 다시 정리하세요.`,
    suggestedFollowUps: ["근거별로 충족 조건과 미충족 조건을 표로 나눠 주세요.", "다음 1주일 실행 체크리스트로 바꿔 주세요."],
    citations: toCitationPayload(evidence),
    llmUsed: false,
    generatedAt: Date.now(),
  };
}

export async function answerAiProjectFollowUp(input: AiProjectFollowUpInput): Promise<AiProjectFollowUpAnswer> {
  const evidence = retrieveEvidence(input);

  try {
    const response = await invokeLLM({
      messages: [
        {
          role: "system",
          content:
            "당신은 RAG 기반 한국어 AI 서비스의 후속질문 상담가입니다. 제공된 초기 분석과 근거를 우선 사용하고, 모르는 내용은 모른다고 말합니다.",
        },
        { role: "user", content: buildFollowUpPrompt(input, evidence) },
      ],
    });

    const answer = parseLlmContent(response.choices[0]?.message.content).trim();

    if (!answer) {
      return fallbackFollowUpAnswer(input, evidence);
    }

    return {
      answer,
      suggestedFollowUps: ["근거별로 더 자세히 풀어 주세요.", "실행 순서를 체크리스트로 다시 정리해 주세요."],
      citations: toCitationPayload(evidence),
      llmUsed: true,
      generatedAt: Date.now(),
    };
  } catch (error) {
    console.error("[AI Project] follow-up generation failed", error);
    return fallbackFollowUpAnswer(input, evidence);
  }
}
