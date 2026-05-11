# AI Project Showcase

RAG(검색 증강 생성) 스타일의 **미니 프로젝트 쇼케이스** 웹 애플리케이션입니다. 네 가지 도메인(커리어, 정책, 연구 리뷰, 공지 QA)에 대해 **근거 문서를 먼저 검색**한 뒤 **LLM으로 구조화된 리포트**를 생성합니다.

## 기술 스택

- **프론트엔드**: React 19, Vite, tRPC React Query, Tailwind CSS
- **백엔드**: Express, tRPC, TypeScript
- **데이터**: Drizzle ORM / MySQL(선택, 인증·세션 등 플랫폼 연동 시)

---

## LLM 구현

LLM 호출은 `server/_core/llm.ts`의 **`invokeLLM`** 함수로 통합되어 있습니다.

- **API**: OpenAI 호환 Chat Completions 엔드포인트  
  - 기본 URL: `https://forge.manus.im/v1/chat/completions`  
  - 환경 변수 `BUILT_IN_FORGE_API_URL`로 엔드포인트를 덮어쓸 수 있습니다.
- **인증**: `BUILT_IN_FORGE_API_KEY`(Bearer 토큰). 미설정 시 `invokeLLM`은 오류를 발생시킵니다.
- **모델**: `gemini-2.5-flash`
- **기능 요약**:
  - 멀티모달 메시지 타입(텍스트, 이미지 URL, 파일 URL) 정규화
  - 선택적 **도구(tool) 호출** 및 `tool_choice` 정규화
  - **`response_format`**: `text`, `json_object`, **`json_schema`**(구조화 출력) 지원
  - `max_tokens`, `thinking`(budget_tokens) 등 요청 페이로드 구성

분석 리포트 생성 시에는 `json_schema`로 **고정 스키마 JSON**만 받도록 LLM을 호출합니다(`server/aiProjectEngine.ts`의 `runAiProject`).

---

## RAG(검색·증강) 구현

이 저장소의 RAG는 **벡터 DB나 임베딩 API 없이**, 서버 메모리에 올라간 **샘플 지식베이스**와 **사용자 입력 문서**를 대상으로 하는 **경량 검색(retrieval)** 입니다. 구현 위치는 `server/aiProjectEngine.ts`입니다.

### 검색(`retrieveEvidence`)

1. **쿼리 텍스트**를 `query`, `profile`, 지역·나이·소득 등 필드와 `documentText`로 합칩니다.
2. **토큰화** 후(한글·영숫자 단어, 길이 2 이상), 지식베이스 청크의 제목·본문·태그와 **토큰 겹침 수**로 점수를 냅니다. 태그가 질의 문자열에 직접 포함되면 가산점을 줍니다.
3. **`projectType`**(career / policy / research / notice)에 맞는 청크만 사용합니다.
4. **`documentText`가 있으면** “사용자 제공 문서”를 최우선 근거로 앞에 붙입니다(관련도 고정).
5. 상위 N개(기본 3개)를 **근거(evidence)** 로 반환합니다.

### 콘텐츠 수집(`server/contentIngestion.ts`)

입력을 검색·프롬프트에 넣기 전에 **`enrichAiProjectInput`**으로 보강할 수 있습니다.

- **공지 URL(`sourceUrl`)**: 공개 HTTP(S)만 허용, 사설 IP 차단, HTML에서 텍스트 추출 후 길이 제한.
- **PDF 업로드**: `pdf-parse`로 텍스트 추출 후 `documentText`에 반영.

즉, 파이프라인은 **Document intake → (선택) URL/PDF 텍스트화 → 토큰·태그 기반 retrieval → LLM reasoning → 인용·도메인 상세 필드**에 가깝게 동작합니다. 임베딩 벡터 검색은 포함되어 있지 않습니다.

---

## 동작 방식

1. **클라이언트**(`client/src/pages/Home.tsx` 등)에서 프로젝트 유형과 질문·프로필·문서를 입력합니다.
2. **tRPC** `aiProjects.analyze` 뮤테이션이 서버로 전달됩니다(`server/routers.ts`).
3. 서버는 **`enrichAiProjectInput`**으로 URL/PDF를 텍스트로 합친 뒤 **`retrieveEvidence`**로 근거 청크를 고릅니다.
4. **`runAiProject`**:
   - 근거를 한국어 프롬프트에 넣고, 시스템 역할은 “RAG MVP 분석 엔진, 근거 우선”으로 고정합니다.
   - LLM이 성공하면 JSON 스키마에 맞는 **요약·추천·실행 계획·위험·신뢰도·후속 질문 샘플**을 파싱해 `AiProjectReport`로 반환합니다.
   - 실패 시 **`fallbackReport`**: 근거만으로 백업 리포트를 만들고 `llmUsed: false`로 표시합니다.
5. **후속 질문**은 `aiProjects.answerFollowUp`으로 **`answerAiProjectFollowUp`**이 호출되며, 초기 리포트·대화·동일 retrieval 근거를 넣어 자연어 답변을 생성합니다(실패 시 근거 기반 폴백).

UI에서는 리포트 하단 등에서 **`llmUsed`**로 실제 LLM 생성 여부를 구분할 수 있습니다.

---

## 실행 방법

### 요구 사항

- Node.js(프로젝트에 맞는 LTS 권장)
- [pnpm](https://pnpm.io/) (패키지 매니저로 `pnpm` 사용)

### 설치

```bash
pnpm install
```

### 환경 변수

AI 리포트·후속 답변에 LLM을 쓰려면 **Forge API 키**가 필요합니다.

| 변수 | 설명 |
|------|------|
| `BUILT_IN_FORGE_API_KEY` | **필수(LLM 사용 시)**. Chat Completions API용 Bearer 키. |
| `BUILT_IN_FORGE_API_URL` | 선택. 기본은 Manus Forge 호환 엔드포인트 루트(코드에서 `/v1/chat/completions`로 조합). |
| `PORT` | 선택. 기본 `3000`. 사용 중이면 `3001` 등 가까운 포트로 자동 선택될 수 있습니다. |

OAuth·DB·스토리지 등 플랫폼 전체 기능을 쓰는 경우 `DATABASE_URL`, `JWT_SECRET`, `OAUTH_SERVER_URL` 등이 추가로 필요할 수 있습니다. **데모 AI 분석 API만** 쓸 때는 위 Forge 관련 변수가 핵심입니다.

`.env` 파일을 프로젝트 루트에 두면 `dotenv`로 로드됩니다.

### 개발 서버

```bash
pnpm dev
```

콘솔에 표시되는 `http://localhost:<포트>/` 로 브라우저에서 접속합니다. 개발 모드에서는 Vite가 같은 프로세스에서 프론트를 제공하고, API는 `/api/trpc` 아래로 연결됩니다.

### 프로덕션 빌드·실행

```bash
pnpm build
pnpm start
```

### 테스트

```bash
pnpm test
```

`server/aiProjectEngine.test.ts`, `server/aiProjects.followup.test.ts` 등에서 LLM을 모킹한 단위 테스트가 포함되어 있습니다.

### 데이터베이스 마이그레이션(선택)

```bash
pnpm db:push
```

---

## API 개요(tRPC)

| 절차 | 타입 | 설명 |
|------|------|------|
| `aiProjects.previewEvidence` | query | 입력만으로 **검색 근거 미리보기**(LLM 호출 없음). |
| `aiProjects.analyze` | mutation | 근거 검색 + **구조화 LLM 리포트** 생성. |
| `aiProjects.answerFollowUp` | mutation | 초기 리포트·대화·근거를 넣은 **후속 질문 답변**. |

---

## 라이선스

MIT
