/*
 * Neo-Brutalist Academic Lab MVP
 * 기존 쇼케이스를 실제 tRPC 기반 AI 분석 데모로 확장한 단일 랜딩/실행 화면입니다.
 */
import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  BookOpenText,
  BrainCircuit,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  Database,
  FileSearch,
  Landmark,
  Layers3,
  Loader2,
  MessageSquareQuote,
  Network,
  Search,
  Sparkles,
  Target,
} from "lucide-react";
import { AIChatBox, type Message } from "@/components/AIChatBox";
import { trpc } from "@/lib/trpc";

type ProjectKey = "career" | "policy" | "research" | "notice";

type UploadedPdfInput = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
};

type DemoForm = {
  query: string;
  profile: string;
  region: string;
  age: string;
  income: string;
  employmentStatus: string;
  documentText: string;
  sourceUrl: string;
};

const assetUrls = {
  hero:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663647712321/6iMdiM3vbBkx9wzURkwSAS/ai_rag_lab_hero-aTeKbMz7QrDMGBiv3MiZha.webp",
  career:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663647712321/6iMdiM3vbBkx9wzURkwSAS/ai_career_service_panel-FKNszqVuY7g4hPGbPnCLrd.webp",
  policy:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663647712321/6iMdiM3vbBkx9wzURkwSAS/ai_policy_service_panel-aBN7fv5QEjPTs7dJB2L4ut.webp",
  researchNotice:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663647712321/6iMdiM3vbBkx9wzURkwSAS/ai_research_notice_panel-FXUvGw6xGyvWtEr2pPxXt9.webp",
  notice:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663647712321/6iMdiM3vbBkx9wzURkwSAS/ai_notice_service_panel-nBuXkdqS9FrhZibH82VTiM.webp",
};

const defaultForms: Record<ProjectKey, DemoForm> = {
  career: {
    query: "백엔드 직무 지원을 위해 현재 이력서에서 어떤 기술을 보완해야 하나요?",
    profile: "컴퓨터공학 전공, React 프로젝트 2개, Python 기초, SQL은 수업 프로젝트 수준입니다.",
    region: "",
    age: "",
    income: "",
    employmentStatus: "취업 준비생",
    documentText: "지원 희망 직무는 주니어 백엔드 개발자이며, 포트폴리오에 배포 경험과 테스트 코드가 부족합니다.",
    sourceUrl: "",
  },
  policy: {
    query: "서울 거주 미취업 청년이 받을 수 있는 월세 또는 취업 지원 정책을 알려 주세요.",
    profile: "대학 졸업 예정자이며 현재 정규직 소득은 없습니다.",
    region: "서울",
    age: "26세",
    income: "월 소득 없음, 부모와 별도 거주",
    employmentStatus: "미취업",
    documentText: "임대차계약서는 보유하고 있으나 정책별 중복 수혜 가능 여부가 궁금합니다.",
    sourceUrl: "",
  },
  research: {
    query: "RAG 관련 논문을 세미나 발표용으로 요약할 때 무엇을 중심으로 봐야 하나요?",
    profile: "LLM 수업 미니 프로젝트 팀이며, 논문 리뷰 발표를 준비하고 있습니다.",
    region: "",
    age: "",
    income: "",
    employmentStatus: "학생 연구팀",
    documentText: "관심 주제는 chunking, embedding, retriever 평가, hallucination 감소입니다.",
    sourceUrl: "",
  },
  notice: {
    query: "장학금 신청 마감일, 제출 서류, 신청 자격을 한 번에 정리해 주세요.",
    profile: "직전 학기 15학점 이수, 평점 3.4인 재학생입니다.",
    region: "학과 사무실",
    age: "",
    income: "",
    employmentStatus: "재학생",
    documentText: "공지에서 요구하는 신청서와 성적증명서가 필요한지 확인하고 싶습니다.",
    sourceUrl: "",
  },
};

const projects = [
  {
    key: "career" as const,
    priority: "01",
    title: "AI 커리어 로드맵 및 채용 공고 분석",
    label: "Career RAG Coach",
    icon: BriefcaseBusiness,
    image: assetUrls.career,
    signal: "실행형 MVP",
    summary:
      "이력서와 희망 직무를 채용 공고 지식베이스와 비교해 직무 적합도, 부족 역량, 4주 학습 로드맵, 면접 질문을 생성합니다.",
    stakeholders: "취업 준비생, 대학생, 이직자, 대학 취업지원센터",
    data: "직무별 채용 공고, 기술 스택 요구사항, 이력서 메모, 포트폴리오 설명",
    ai: ["채용 공고 근거 검색", "역량 갭 분석", "우선 학습 순서 생성", "면접 질문 제안"],
  },
  {
    key: "policy" as const,
    priority: "02",
    title: "AI 맞춤형 정책 수혜 및 복지 탐색",
    label: "Policy Benefit Navigator",
    icon: Landmark,
    image: assetUrls.policy,
    signal: "조건 매칭 MVP",
    summary:
      "연령, 지역, 소득, 취업 상태를 정책 공고 지식베이스와 대조해 수혜 가능성, 준비 서류, 제외 조건을 안내합니다.",
    stakeholders: "청년, 시민, 소상공인, 지자체 민원 담당자",
    data: "정부·지자체 정책 공고, 신청 자격, 준비 서류, 중복 수혜 제한",
    ai: ["자격 조건 매칭", "정책 근거 요약", "탈락 위험 감지", "신청 체크리스트 생성"],
  },
  {
    key: "research" as const,
    priority: "03",
    title: "AI 논문 요약 및 연구 동향 분석",
    label: "Research Review Assistant",
    icon: BookOpenText,
    image: assetUrls.researchNotice,
    signal: "연구 조교 MVP",
    summary:
      "논문 메모나 연구 주제를 입력하면 연구 배경, 방법론, 평가 관점, 한계점, 후속 질문을 구조화합니다.",
    stakeholders: "대학생, 대학원생, 연구실, 세미나 팀",
    data: "논문 초록·메모, 방법론 키워드, 평가 체크리스트, 세미나 질문",
    ai: ["논문 구조화 요약", "평가 기준 추출", "한계점 정리", "세미나 질문 생성"],
  },
  {
    key: "notice" as const,
    priority: "04",
    title: "AI 공지사항 QA 및 일정 추적",
    label: "Notice Evidence QA",
    icon: BellRing,
    image: assetUrls.notice,
    signal: "빠른 운영 MVP",
    summary:
      "장학금, 현장실습, 특강 공지의 마감일, 대상, 장소, 제출 서류, 문의 부서를 자연어 질문으로 확인합니다.",
    stakeholders: "학생, 교직원, 기관 담당자, 사내 구성원",
    data: "학과 공지, 학교 포털, 기관 알림, 첨부 문서와 일정 정보",
    ai: ["마감일 추출", "신청 자격 QA", "준비물 체크", "담당 부서 안내"],
  },
];

const pipeline = [
  { title: "Document Intake", desc: "공고, 정책, 논문, 공지 데이터를 도메인별 지식베이스로 수집합니다.", icon: ClipboardList },
  { title: "Lightweight Retrieval", desc: "입력 질문과 프로필에 가까운 근거 조각을 서버에서 먼저 찾습니다.", icon: Database },
  { title: "Grounded Prompting", desc: "검색된 근거만 LLM 프롬프트에 넣어 과도한 추정을 줄입니다.", icon: Search },
  { title: "Structured AI Report", desc: "요약, 추천, 실행 계획, 주의 사항을 JSON 리포트로 받습니다.", icon: BrainCircuit },
  { title: "Evidence UX", desc: "최종 화면에 답변과 근거 문서 조각을 함께 표시합니다.", icon: MessageSquareQuote },
];

const comparison = [
  ["커리어 로드맵", "이력서/공고", "역량 갭", "학습 로드맵", "포트폴리오 코칭"],
  ["정책·복지 탐색", "조건/지역", "수혜 가능성", "서류 체크", "지자체 상담봇"],
  ["논문 요약", "논문 메모", "연구 구조", "세미나 질문", "동향 분석"],
  ["공지사항 QA", "공지 본문", "마감/서류", "즉시 답변", "알림 자동화"],
];

export default function Home() {
  const [activeProject, setActiveProject] = useState<ProjectKey>("career");
  const [form, setForm] = useState<DemoForm>(defaultForms.career);
  const [uploadedPdf, setUploadedPdf] = useState<UploadedPdfInput | undefined>();
  const [uploadMessage, setUploadMessage] = useState<string>("");
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const analyzeProject = trpc.aiProjects.analyze.useMutation({
    onSuccess: () => {
      setChatMessages([]);
      answerFollowUp.reset();
    },
  });
  const answerFollowUp = trpc.aiProjects.answerFollowUp.useMutation({
    onSuccess: response => {
      setChatMessages(prev => [...prev, { role: "assistant", content: response.answer }]);
    },
    onError: error => {
      setChatMessages(prev => [...prev, { role: "assistant", content: `후속질문 처리 중 오류가 발생했습니다: ${error.message}` }]);
    },
  });
  const activeMeta = useMemo(() => projects.find(project => project.key === activeProject) ?? projects[0], [activeProject]);

  const handleProjectChange = (projectKey: ProjectKey) => {
    setActiveProject(projectKey);
    setForm(defaultForms[projectKey]);
    setUploadedPdf(undefined);
    setUploadMessage("");
    setChatMessages([]);
    analyzeProject.reset();
    answerFollowUp.reset();
  };

  const updateField = (field: keyof DemoForm, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handlePdfFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      setUploadedPdf(undefined);
      setUploadMessage("");
      return;
    }

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setUploadedPdf(undefined);
      setUploadMessage("PDF 파일만 업로드할 수 있습니다.");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setUploadedPdf(undefined);
      setUploadMessage("PDF 파일은 8MB 이하만 분석할 수 있습니다.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64Data = result.includes(",") ? result.split(",")[1] : result;
      setUploadedPdf({
        fileName: file.name,
        mimeType: file.type || "application/pdf",
        sizeBytes: file.size,
        base64Data,
      });
      setUploadMessage(`${file.name} 업로드 준비 완료 · ${(file.size / 1024 / 1024).toFixed(2)}MB`);
    };
    reader.onerror = () => {
      setUploadedPdf(undefined);
      setUploadMessage("PDF 파일을 읽는 중 문제가 발생했습니다.");
    };
    reader.readAsDataURL(file);
  };

  const buildAnalysisInput = () => ({
    projectType: activeProject,
    query: form.query,
    profile: form.profile || undefined,
    region: form.region || undefined,
    age: form.age || undefined,
    income: form.income || undefined,
    employmentStatus: form.employmentStatus || undefined,
    documentText: form.documentText || undefined,
    sourceUrl: form.sourceUrl || undefined,
    uploadedPdf,
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    analyzeProject.mutate(buildAnalysisInput());
  };

  const handleFollowUpSend = (content: string) => {
    if (!analyzeProject.data) return;

    const nextMessages: Message[] = [...chatMessages, { role: "user", content }];
    setChatMessages(nextMessages);
    answerFollowUp.mutate({
      ...buildAnalysisInput(),
      report: analyzeProject.data,
      messages: nextMessages.flatMap(message =>
        message.role === "user" || message.role === "assistant" ? [{ role: message.role, content: message.content }] : [],
      ),
    });
  };

  return (
    <main className="min-h-screen bg-[var(--lab-paper)] text-foreground">
      <section className="hero-shell relative overflow-hidden border-b-[3px] border-black bg-[#111111] text-white">
        <img src={assetUrls.hero} alt="RAG 기반 AI 프로젝트 연구 보드" className="absolute inset-0 h-full w-full object-cover opacity-72" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.94)_0%,rgba(0,0,0,0.76)_38%,rgba(0,0,0,0.16)_82%)]" />
        <div className="relative z-10 mx-auto grid min-h-[720px] max-w-7xl grid-cols-1 gap-12 px-5 py-8 md:px-8 lg:grid-cols-[0.86fr_1.14fr] lg:py-10">
          <aside className="hidden border-r border-white/20 pr-6 lg:block">
            <div className="sticky top-8 space-y-8">
              <div className="inline-flex items-center gap-2 border-2 border-lime-300 bg-black/50 px-3 py-2 font-mono text-xs uppercase tracking-[0.22em] text-lime-200">
                <Network className="h-4 w-4" /> AI MVP Lab
              </div>
              <nav className="space-y-3 text-sm text-white/72">
                {projects.map(project => (
                  <button
                    key={project.key}
                    type="button"
                    onClick={() => handleProjectChange(project.key)}
                    className={`group flex w-full items-center justify-between border px-4 py-3 text-left transition ${
                      activeProject === project.key ? "border-lime-300 bg-lime-300 text-black" : "border-white/15 bg-white/5 hover:border-lime-300 hover:bg-white/10"
                    }`}
                  >
                    <span className="font-mono">P{project.priority}</span>
                    <span className="max-w-[210px] text-right font-semibold">{project.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </aside>

          <div className="flex flex-col justify-between py-6 lg:py-10">
            <header className="mb-16 flex items-center justify-between gap-4">
              <div className="border-2 border-white bg-black px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-white shadow-[6px_6px_0_#b8f11f]">
                Team 김이최
              </div>
              <a href="#demo" className="hidden border border-white/30 px-4 py-2 text-sm text-white/82 transition hover:border-white hover:bg-white hover:text-black sm:inline-flex">
                실제 AI 데모 실행
              </a>
            </header>

            <div className="max-w-3xl">
              <div className="mb-7 inline-flex items-center gap-2 border-2 border-black bg-lime-300 px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.16em] text-black shadow-[5px_5px_0_#2557ff]">
                <Sparkles className="h-4 w-4" /> AI 활용 프로젝트 실제 개발
              </div>
              <h1 className="max-w-3xl text-[clamp(3.1rem,8vw,7.7rem)] font-black leading-[0.88] tracking-[-0.07em]">
                네 개의 기획서 주제를 실행 가능한 AI MVP로 전환
              </h1>
              <p className="mt-8 max-w-2xl text-lg leading-8 text-white/78 md:text-xl">
                각 프로젝트는 서버에서 근거 문서를 먼저 검색한 뒤 LLM으로 구조화 리포트를 생성합니다. 사용자는 아래 데모에서 입력값을 바꾸고 실제 응답을 확인할 수 있습니다.
              </p>
              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <a href="#demo" className="inline-flex items-center justify-center gap-2 border-2 border-lime-300 bg-lime-300 px-6 py-4 font-bold text-black shadow-[7px_7px_0_#ffffff] transition hover:-translate-y-1 hover:shadow-[10px_10px_0_#ffffff]">
                  AI 데모 실행하기 <ArrowRight className="h-5 w-5" />
                </a>
                <a href="#pipeline" className="inline-flex items-center justify-center gap-2 border-2 border-white bg-black/45 px-6 py-4 font-bold text-white transition hover:bg-white hover:text-black">
                  구현 구조 확인
                </a>
              </div>
            </div>

            <div className="mt-16 grid grid-cols-2 gap-3 md:grid-cols-4">
              {["서버 AI API", "근거 검색", "구조화 리포트", "4개 MVP"].map(item => (
                <div key={item} className="border border-white/18 bg-black/45 p-4 backdrop-blur">
                  <CheckCircle2 className="mb-3 h-5 w-5 text-lime-200" />
                  <p className="text-sm font-semibold text-white/86">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="pipeline" className="relative border-b-[3px] border-black bg-[var(--lab-paper)] px-5 py-20 md:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
            <div>
              <p className="section-kicker">IMPLEMENTED ARCHITECTURE</p>
              <h2 className="section-title">소개 페이지가 아니라 실제 요청을 처리하는 AI 파이프라인</h2>
              <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
                이번 구현은 단순 카드 UI가 아니라, 클라이언트 입력 폼, tRPC 서버 절차, 경량 검색 엔진, LLM 구조화 응답, 근거 표시 컴포넌트로 구성됩니다.
              </p>
            </div>
            <div className="pipeline-grid">
              {pipeline.map((step, index) => {
                const Icon = step.icon;
                return (
                  <article key={step.title} className="pipeline-card group">
                    <div className="flex items-start justify-between gap-4">
                      <div className="icon-stamp">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="font-mono text-4xl font-black text-black/12">{String(index + 1).padStart(2, "0")}</span>
                    </div>
                    <h3 className="mt-7 text-2xl font-black tracking-[-0.04em]">{step.title}</h3>
                    <p className="mt-3 leading-7 text-muted-foreground">{step.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section id="demo" className="border-b-[3px] border-black bg-[#efeadf] px-5 py-24 md:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 grid gap-6 lg:grid-cols-[0.82fr_1.18fr] lg:items-end">
            <div>
              <p className="section-kicker">LIVE MVP DEMO</p>
              <h2 className="section-title max-w-4xl">프로젝트별 입력을 넣고 AI 분석 리포트를 생성하세요</h2>
            </div>
            <p className="text-lg leading-8 text-muted-foreground">
              현재 데모는 개인정보를 저장하지 않고 서버에서 즉시 분석합니다. 실제 서비스로 확장할 때는 원문 수집, 사용자 인증, 결과 저장, 일정 알림을 추가할 수 있습니다.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="space-y-4">
              {projects.map(project => {
                const Icon = project.icon;
                return (
                  <button
                    key={project.key}
                    type="button"
                    onClick={() => handleProjectChange(project.key)}
                    className={`w-full border-[3px] border-black p-5 text-left shadow-[7px_7px_0_#111] transition hover:-translate-y-1 ${
                      activeProject === project.key ? "bg-lime-300" : "bg-white hover:bg-[#fbf7ef]"
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="icon-stamp h-10 w-10 shadow-[3px_3px_0_#2557ff]"><Icon className="h-5 w-5" /></span>
                        <span className="font-mono text-xs font-black uppercase tracking-[0.14em]">{project.label}</span>
                      </div>
                      <span className="border-2 border-black bg-white px-2 py-1 font-mono text-xs font-black">P{project.priority}</span>
                    </div>
                    <h3 className="text-2xl font-black tracking-[-0.04em]">{project.title}</h3>
                    <p className="mt-3 leading-7 text-muted-foreground">{project.summary}</p>
                  </button>
                );
              })}
            </div>

            <div className="border-[3px] border-black bg-white shadow-[12px_12px_0_#2557ff]">
              <div className="grid border-b-[3px] border-black bg-[#111] text-white md:grid-cols-[0.46fr_0.54fr]">
                <img src={activeMeta.image} alt={`${activeMeta.title} 데모 이미지`} className="h-full min-h-[260px] w-full object-cover opacity-90" />
                <div className="p-6">
                  <div className="mb-4 inline-flex border-2 border-lime-300 px-3 py-1 font-mono text-xs font-black text-lime-200">{activeMeta.signal}</div>
                  <h3 className="text-3xl font-black leading-tight tracking-[-0.05em]">{activeMeta.title}</h3>
                  <p className="mt-4 text-sm leading-7 text-white/72">{activeMeta.data}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {activeMeta.ai.map(item => (
                      <span key={item} className="border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/86">{item}</span>
                    ))}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5 p-6 md:p-8">
                <Field label="핵심 질문" value={form.query} onChange={value => updateField("query", value)} multiline required />
                <Field label="사용자 프로필 또는 상황" value={form.profile} onChange={value => updateField("profile", value)} multiline />
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={activeProject === "policy" ? "거주 지역" : activeProject === "notice" ? "기관/장소" : "지역 또는 맥락"} value={form.region} onChange={value => updateField("region", value)} />
                  <Field label="나이" value={form.age} onChange={value => updateField("age", value)} />
                  <Field label={activeProject === "policy" ? "소득/재산 조건" : "추가 조건"} value={form.income} onChange={value => updateField("income", value)} />
                  <Field label="현재 상태" value={form.employmentStatus} onChange={value => updateField("employmentStatus", value)} />
                </div>
                <Field label="문서 메모 또는 원문 일부" value={form.documentText} onChange={value => updateField("documentText", value)} multiline />
                <div className="grid gap-4 md:grid-cols-[1fr_0.9fr]">
                  <Field
                    label="공지사항·논문·공고 URL"
                    value={form.sourceUrl}
                    onChange={value => updateField("sourceUrl", value)}
                    placeholder="https://example.ac.kr/notice/123"
                  />
                  <label className="block">
                    <span className="mb-2 block font-mono text-xs font-black uppercase tracking-[0.12em] text-blue-700">PDF 파일 업로드</span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handlePdfFileChange}
                      className="block w-full cursor-pointer border-2 border-black bg-[#fbf7ef] text-sm font-semibold file:mr-4 file:border-0 file:border-r-2 file:border-black file:bg-lime-300 file:px-4 file:py-3 file:font-black file:text-black"
                    />
                    <p className={`mt-2 text-xs font-semibold ${uploadedPdf ? "text-lime-700" : "text-muted-foreground"}`}>
                      {uploadMessage || "선택 사항 · PDF 8MB 이하 · 서버에서 본문을 추출해 근거로 사용"}
                    </p>
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={analyzeProject.isPending || form.query.trim().length < 6}
                  className="inline-flex w-full items-center justify-center gap-2 border-[3px] border-black bg-lime-300 px-6 py-4 font-black text-black shadow-[7px_7px_0_#111] transition hover:-translate-y-1 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {analyzeProject.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
                  {analyzeProject.isPending ? "AI 리포트 생성 중" : "이 프로젝트 AI 리포트 생성"}
                </button>
              </form>

              <ResultPanel result={analyzeProject.data} error={analyzeProject.error?.message} />
              <FollowUpChatPanel
                result={analyzeProject.data}
                messages={chatMessages}
                onSendMessage={handleFollowUpSend}
                isLoading={answerFollowUp.isPending}
              />
            </div>
          </div>
        </div>
      </section>

      <section id="projects" className="bg-[var(--lab-paper)] px-5 py-24 md:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 flex flex-col justify-between gap-6 border-b-[3px] border-black pb-8 lg:flex-row lg:items-end">
            <div>
              <p className="section-kicker">PROJECT CARDS</p>
              <h2 className="section-title max-w-4xl">각 프로젝트의 실제 개발 단위</h2>
            </div>
            <p className="max-w-md text-base leading-7 text-muted-foreground">
              네 프로젝트는 같은 AI 엔진을 공유하지만, 입력값과 결과 해석 관점은 도메인별로 다르게 설계했습니다.
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {projects.map(project => {
              const Icon = project.icon;
              return (
                <article key={project.key} className="border-[3px] border-black bg-white p-6 shadow-[9px_9px_0_#111]">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <div className="icon-stamp"><Icon className="h-6 w-6" /></div>
                    <span className="border-2 border-black bg-[#efeadf] px-3 py-1 font-mono text-xs font-black">{project.label}</span>
                  </div>
                  <h3 className="text-3xl font-black tracking-[-0.045em]">{project.title}</h3>
                  <p className="mt-4 leading-7 text-muted-foreground">{project.summary}</p>
                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <InfoBlock title="이해관계자" value={project.stakeholders} />
                    <ListBlock title="AI 기능" items={project.ai} />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section id="comparison" className="border-y-[3px] border-black bg-[var(--lab-ink)] px-5 py-24 text-white md:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-12 lg:grid-cols-[0.72fr_1.28fr]">
            <div>
              <p className="section-kicker text-lime-200">BUILD BOARD</p>
              <h2 className="section-title text-white">MVP별 입력·분석·출력 비교</h2>
              <p className="mt-6 text-lg leading-8 text-white/70">
                공통 엔진을 사용하더라도 실제 서비스 품질은 어떤 입력을 받고, 어떤 근거를 보여주며, 결과를 어떻게 실행 가능한 형태로 바꾸는지에 달려 있습니다.
              </p>
              <div className="mt-8 grid gap-3">
                {["프로젝트별 입력 폼", "서버 LLM 호출", "근거 문서 표시", "테스트 가능한 API"].map(item => (
                  <div key={item} className="flex items-center gap-3 border border-white/18 bg-white/6 p-4">
                    <Target className="h-5 w-5 text-lime-200" />
                    <span className="font-semibold text-white/88">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-hidden border-2 border-white bg-[#f6f0e4] text-black shadow-[10px_10px_0_#b8f11f]">
              <div className="grid grid-cols-5 border-b-2 border-black bg-lime-300 font-mono text-xs font-black uppercase tracking-[0.08em]">
                <div className="p-4">프로젝트</div>
                <div className="p-4">입력</div>
                <div className="p-4">AI 판단</div>
                <div className="p-4">출력</div>
                <div className="p-4">확장</div>
              </div>
              {comparison.map(row => (
                <div key={row[0]} className="grid grid-cols-1 border-b-2 border-black last:border-b-0 md:grid-cols-5">
                  {row.map((cell, idx) => (
                    <div key={`${row[0]}-${idx}`} className={`border-black p-4 text-sm leading-6 md:border-r-2 md:last:border-r-0 ${idx === 0 ? "font-black" : "text-muted-foreground"}`}>
                      {cell}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function Field({ label, value, onChange, multiline = false, required = false, placeholder }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; required?: boolean; placeholder?: string }) {
  const sharedClass = "mt-2 w-full border-2 border-black bg-[#fbf7ef] px-4 py-3 text-sm font-semibold leading-6 outline-none transition focus:bg-white focus:shadow-[4px_4px_0_#b8f11f]";
  return (
    <label className="block">
      <span className="font-mono text-xs font-black uppercase tracking-[0.14em] text-blue-700">{label}</span>
      {multiline ? (
        <textarea value={value} onChange={event => onChange(event.target.value)} required={required} rows={4} placeholder={placeholder} className={sharedClass} />
      ) : (
        <input value={value} onChange={event => onChange(event.target.value)} required={required} placeholder={placeholder} className={sharedClass} />
      )}
    </label>
  );
}

function FollowUpChatPanel({
  result,
  messages,
  onSendMessage,
  isLoading,
}: {
  result: ReturnType<typeof trpc.aiProjects.analyze.useMutation>["data"];
  messages: Message[];
  onSendMessage: (content: string) => void;
  isLoading: boolean;
}) {
  if (!result) {
    return (
      <section className="border-2 border-dashed border-black/30 bg-white/50 p-6 text-sm leading-7 text-muted-foreground">
        AI 리포트를 먼저 생성하면, 이 영역에서 결과 근거를 바탕으로 후속질문을 이어갈 수 있습니다.
      </section>
    );
  }

  return (
    <section className="border-[3px] border-black bg-white p-5 shadow-[8px_8px_0_#111]">
      <div className="mb-4 flex flex-col gap-2 border-b-2 border-black pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="font-mono text-xs font-black uppercase tracking-[0.14em] text-blue-700">FOLLOW-UP CHAT</p>
          <h3 className="mt-2 text-2xl font-black tracking-[-0.04em]">분석 결과에 이어 질문하기</h3>
        </div>
        <p className="max-w-md text-sm leading-6 text-muted-foreground">
          위 리포트의 요약, 추천, 실행 계획, 근거 문서를 함께 전달해 답변합니다. 원문에 없는 내용은 추정으로 표시하도록 설계했습니다.
        </p>
      </div>
      <AIChatBox
        messages={messages}
        onSendMessage={onSendMessage}
        isLoading={isLoading}
        height={430}
        placeholder="예: 내 조건에서 먼저 확인해야 할 탈락 조건만 정리해줘"
        emptyStateMessage="후속질문을 입력하거나 아래 예시 질문을 선택하세요."
        suggestedPrompts={result.sampleFollowUps.slice(0, 3)}
        className="rounded-none border-2 border-black shadow-none"
      />
    </section>
  );
}

function ResultPanel({ result, error }: { result: ReturnType<typeof trpc.aiProjects.analyze.useMutation>["data"]; error?: string }) {
  if (error) {
    return (
      <div className="border-t-[3px] border-black bg-red-50 p-6 text-red-900">
        <strong>AI 리포트 생성 오류:</strong> {error}
      </div>
    );
  }

  if (!result) {
    return (
      <div className="border-t-[3px] border-black bg-[#fbf7ef] p-6">
        <div className="flex items-start gap-3">
          <MessageSquareQuote className="mt-1 h-5 w-5 text-blue-700" />
          <p className="leading-7 text-muted-foreground">아직 생성된 리포트가 없습니다. 위 입력값을 수정한 뒤 버튼을 누르면 서버 AI 분석 결과와 근거 문서가 이 영역에 표시됩니다.</p>
        </div>
      </div>
    );
  }

  return (
    <section className="border-t-[3px] border-black bg-[#101010] p-6 text-white md:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex border-2 border-lime-300 px-3 py-1 font-mono text-xs font-black text-lime-200">
          {result.llmUsed ? "LLM GENERATED" : "LOCAL FALLBACK"}
        </div>
        <div className="font-mono text-xs text-white/62">신뢰도 {Math.round(result.confidence * 100)}% · {new Date(result.generatedAt).toLocaleString()}</div>
      </div>
      <h3 className="text-3xl font-black tracking-[-0.045em]">AI 분석 리포트</h3>
      <p className="mt-4 text-lg leading-8 text-white/82">{result.summary}</p>
      {result.projectType === "notice" ? <NoticeDedicatedPanel result={result} /> : null}
      {result.domainDetails?.length ? (
        <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {result.domainDetails.map(detail => (
            <article key={`${detail.label}-${detail.value}`} className="border-2 border-lime-300/70 bg-lime-300/10 p-4">
              <p className="mb-2 font-mono text-xs font-black uppercase tracking-[0.14em] text-lime-200">{detail.label}</p>
              <p className="text-sm font-semibold leading-6 text-white/82">{detail.value}</p>
            </article>
          ))}
        </div>
      ) : null}

      <div className="mt-7 grid gap-5 lg:grid-cols-2">
        <DarkList title="추천 결과" items={result.recommendations} icon={BadgeCheck} />
        <DarkList title="실행 계획" items={result.actionPlan} icon={Layers3} />
        <DarkList title="주의 사항" items={result.riskFlags} icon={FileSearch} />
        <DarkList title="후속 질문" items={result.sampleFollowUps} icon={MessageSquareQuote} />
      </div>

      <div className="mt-8 border-2 border-white/20 bg-white/6 p-5">
        <h4 className="mb-4 font-mono text-xs font-black uppercase tracking-[0.16em] text-lime-200">검색된 근거 문서</h4>
        <div className="space-y-4">
          {result.citations.map(citation => (
            <article key={`${citation.title}-${citation.relevance}`} className="border border-white/15 bg-black/35 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <strong className="text-white">{citation.title}</strong>
                <span className="font-mono text-xs text-lime-200">relevance {Math.round(citation.relevance * 100)}%</span>
              </div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/46">{citation.source}</p>
              <p className="mt-2 text-sm leading-7 text-white/72">{citation.excerpt}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function NoticeDedicatedPanel({ result }: { result: NonNullable<ReturnType<typeof trpc.aiProjects.analyze.useMutation>["data"]> }) {
  const pick = (keyword: string) => result.domainDetails?.find(detail => detail.label.includes(keyword))?.value ?? "근거 문서에서 추가 확인이 필요합니다.";
  const noticeSections = [
    { label: "마감일", value: pick("마감"), accent: "bg-lime-300 text-black" },
    { label: "제출서류", value: pick("서류"), accent: "bg-white text-black" },
    { label: "담당부서", value: pick("부서"), accent: "bg-blue-600 text-white" },
    { label: "자격조건", value: pick("자격"), accent: "bg-[#ffef5a] text-black" },
  ];

  return (
    <section className="mt-7 border-[3px] border-lime-300 bg-[#f6f0e4] p-5 text-black shadow-[8px_8px_0_#b8f11f]">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-4">
        <div>
          <p className="font-mono text-xs font-black uppercase tracking-[0.16em] text-blue-700">Notice Evidence QA 전용 결과</p>
          <h4 className="mt-2 text-2xl font-black tracking-[-0.04em]">공지 확인 체크포인트</h4>
        </div>
        <span className="border-2 border-black bg-lime-300 px-3 py-1 font-mono text-xs font-black">마감·서류·부서·자격</span>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {noticeSections.map(section => (
          <article key={section.label} className="border-2 border-black bg-white p-4 shadow-[4px_4px_0_#111]">
            <span className={`inline-flex border-2 border-black px-3 py-1 font-mono text-xs font-black ${section.accent}`}>{section.label}</span>
            <p className="mt-4 text-sm font-bold leading-7 text-neutral-800">{section.value}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
function InfoBlock({ title, value }: { title: string; value: string }) {
  return (
    <div className="border-2 border-black bg-[#fbf7ef] p-4 shadow-[4px_4px_0_#d8d1c4]">
      <p className="mb-2 font-mono text-xs font-black uppercase tracking-[0.14em] text-blue-700">{title}</p>
      <p className="text-sm font-semibold leading-6 text-muted-foreground">{value}</p>
    </div>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="border-2 border-black bg-[#fbf7ef] p-4">
      <div className="mb-3 flex items-center gap-2 font-mono text-xs font-black uppercase tracking-[0.14em]">
        <Layers3 className="h-4 w-4 text-blue-700" /> {title}
      </div>
      <ul className="space-y-2">
        {items.map(item => (
          <li key={item} className="flex gap-2 text-sm font-semibold leading-6 text-muted-foreground">
            <FileSearch className="mt-0.5 h-4 w-4 shrink-0 text-lime-700" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function DarkList({ title, items, icon: Icon }: { title: string; items: string[]; icon: typeof BadgeCheck }) {
  return (
    <div className="border-2 border-white/20 bg-white/7 p-5">
      <div className="mb-4 flex items-center gap-2 font-mono text-xs font-black uppercase tracking-[0.14em] text-lime-200">
        <Icon className="h-4 w-4" /> {title}
      </div>
      <ul className="space-y-3">
        {items.map(item => (
          <li key={item} className="flex gap-3 text-sm font-semibold leading-6 text-white/78">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-200" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
