import type { Project } from '@/types';

const project = {
  id: 'agent-memory',
  title: {
    ko: 'AI Agent 메모리 · 컨텍스트 관리 시스템',
    en: 'AI Agent Memory & Context Management',
  },
  shortDescription: {
    ko: '단기 컨텍스트(STM)와 장기기억(LTM)을 분리한 사용자 기억 서비스 — LTM 전담 개발',
    en: 'A user-memory service split into short-term context (STM) and long-term memory (LTM) — owned the LTM side',
  },
  fullDescription: {
    ko: '에이전트가 턴·세션을 넘어 사용자 맥락을 유지하도록 하는 독립 사용자 기억 서비스입니다. 현재 대화를 토큰 예산 안에서 원문 또는 압축본으로 제공하는 단기 컨텍스트(STM)와, 사용자 취향·지난 대화를 저장·검색하는 장기기억(LTM)으로 분리했습니다. 개발 환경 대화 로그로 회상 품질을 재 보니 기억을 넣은 답변의 약 20%가 오히려 나빠졌고, 원인은 화자를 뒤섞는 자동 추출이어서 사용자 속성은 에이전트가 직접 쓰는 카테고리 기억으로, 지난 대화는 자동 추출 기억으로 나눠 재설계했고 PostgreSQL(pgvector) 기반으로 구현했습니다.',
    en: 'A standalone user-memory service that lets agents retain user context across turns and sessions. It splits into short-term context (STM), which serves the current conversation verbatim or compacted within a token budget, and long-term memory (LTM), which stores and retrieves user preferences and past conversations. Measuring recall quality on dev-environment conversation logs showed about 20% of memory-injected answers getting worse, caused by auto-extraction mixing up speakers, so it was redesigned: user attributes go into category memories the agent writes itself, past conversations into auto-extracted memories, built on PostgreSQL (pgvector).',
  },
  techStack: [
    'Python 3.13',
    'FastAPI',
    'PostgreSQL (pgvector · pg_trgm)',
    'mem0 (vendored)',
    'MCP',
    'Redis Stream',
  ],
  peekLine: {
    ko: '저장 전 독립 판정 LLM이 검증해 기억 오염 루프를 쓰기 시점에 끊는다',
    en: 'An independent judge LLM verifies each memory before it is stored.',
  },
  keyAchievements: [
    {
      ko: '개발 환경 대화 로그로 "기억을 넣으면 답이 나아지는가"부터 측정, 기억을 넣은 답변의 약 20%가 나빠짐을 확인. 임계값 조정 등 세 가설을 실측으로 기각하고 원인을 자동 추출로 좁혀 저장 주체를 바꿈',
      en: 'Measured first whether memory improves answers on dev-environment logs: about 20% of memory-injected answers got worse. Three hypotheses, including threshold tuning, were rejected by measurement, the cause narrowed to auto-extraction, and the writer of memories changed',
    },
    {
      ko: '추출한 기억을 저장 전에 독립 판정 LLM으로 검증 (기준: 귀속·신규성), 어시스턴트 제안이 사용자 생각으로 저장돼 다음 추출에서 반복되는 문제 차단',
      en: 'An independent judge LLM verifies extracted memories before storage (criteria: attribution and novelty), so assistant suggestions are not saved as the user’s own and repeated in later extractions',
    },
    {
      ko: '실사용 벤치를 만들어, 대화 엔진이 기억 검색을 부를 때마다 결과가 조용히 빈 값이던 연동 결함을 발견. 개발 환경 벤치 검색 회상 23% → 90%',
      en: 'Built a real-usage benchmark that exposed an integration bug: every memory search called by the chat engine silently returned nothing. Search recall on the dev benchmark went from 23% to 90%',
    },
    {
      ko: '한국어 대화가 영어 기억으로 저장되던 원인을 모델이 아니라 원본 프롬프트의 영어 예시로 규명, 프롬프트를 줄여 해결',
      en: 'Traced Korean conversations being stored as English memories to the English examples in the upstream prompt, not the model, and fixed it by trimming the prompt',
    },
    {
      ko: '선호·관심사·환경·교훈 4개 카테고리로 기억 관리, 에이전트가 검색·저장·정정하는 기억 도구를 MCP로 제공',
      en: 'Memory managed in four categories (preference, focus, context, learning); tools for the agent to search, store, and correct memories over MCP',
    },
    {
      ko: '샌드박스 실행 서비스 안에 두면 사용자 코드가 기억 DB 자격증명을 읽을 수 있어 독립 서비스로 분리, 검색엔진 없이 PostgreSQL 하나로 한국어 키워드 검색(pg_trgm)까지 처리',
      en: 'Split into a standalone service because, inside the sandbox runtime, user code could read the memory DB credentials; Korean keyword search runs on PostgreSQL alone (pg_trgm), with no search engine',
    },
    {
      ko: '매 턴 주입하는 기억에 글자·건수 상한(잘리면 모델에 고지), 진입점마다 다른 사용자 식별자를 한 계층에서 정규화, 조직 스코프는 프라이버시 문제로 제외',
      en: 'Per-turn character and count caps on injected memories (truncation disclosed to the model); per-entry-point user identifiers normalized in one layer; organization scope excluded for privacy',
    },
    {
      ko: '오픈소스 메모리 엔진(mem0) 벤더링, 검증 게이트·어댑터는 바깥 계층에서 연결해 벤더 수정 최소화',
      en: 'Vendored the mem0 memory engine; the gate and adapters attach from an outer layer to keep vendor changes minimal',
    },
    {
      ko: '매 턴이 아니라 N턴 묶음으로 적재해 추출 토큰 절감(원문은 커서로 재조회), 백그라운드 적재·보존 스윕 워커, 재배포 없이 추출 지시·모델·보존 기간을 바꾸는 런타임 설정',
      en: 'Ingests in N-turn batches to cut extraction tokens (raw text re-read past a cursor); background ingest and retention-sweep workers; runtime settings swap the extraction instruction, models, and retention without a redeploy',
    },
  ],
  posts: [
    {
      slug: 'examples-beat-instructions',
      title: {
        ko: '한국어 대화에서 영어 기억이 추출되던 이유',
        en: 'Why Korean conversations produced English memories',
      },
    },
    {
      slug: 'thresholds-are-measured',
      title: {
        ko: '문장 쌍을 모아 유사도 임계값 0.85를 정한 과정',
        en: 'Setting the 0.85 similarity threshold from sentence pairs',
      },
    },
    {
      slug: 'failures-that-dont-throw',
      title: {
        ko: '예외를 던지지 않는 실패들',
        en: 'The failures that never throw',
      },
    },
    {
      slug: 'vendoring-someone-elses-code',
      title: {
        ko: '오픈소스 13,000줄을 벤더링하기로 한 이유',
        en: 'Why we vendored 13,000 lines of open source',
      },
    },
  ],
  features: [
    'STM/LTM Split',
    'Write-time Verification Gate',
    'Injection Budgeting',
    'Memory Tools (MCP)',
    'Managed Memory Categories',
  ],
  company: {
    ko: '(주)포지큐브',
    en: 'Posicube Inc.',
  },
  period: {
    ko: '2026.03 ~ 현재',
    en: 'Mar 2026 ~ Present',
  },
  detail: {
    architecture: [
      {
        title: {
          ko: '매 턴 회상 흐름',
          en: 'Per-turn Recall Flow',
        },
        description: {
          ko: '대화 오케스트레이터가 매 턴 카테고리 기억 전량과 현재 대화(예산 초과 시 압축본)를 받아 프롬프트를 조립하고, 모델은 필요할 때만 MCP 도구로 기억을 검색·저장하는 흐름. 적재는 신호 한 번으로 끝나 응답을 막지 않습니다. 현재 대화(STM) 구간은 동료 담당입니다.',
          en: 'Each turn the orchestrator assembles the prompt from all category memories and the current conversation (compacted when over budget); the model reaches for MCP memory tools only when needed. Ingest is a single signal that never blocks the response. The current-conversation (STM) part is a colleague’s.',
        },
        mermaidFilePath: {
          ko: '/architecture/agent-memory/recall-sequence.mmd',
          en: '/architecture/agent-memory/recall-sequence-en.mmd',
        },
      },
      {
        title: {
          ko: '기억 적재 파이프라인',
          en: 'Memory Ingest Pipeline',
        },
        description: {
          ko: '대화 원문을 서비스 DB에 복제하지 않고 커서 기반으로 원본 저장소에서 재조회해 N턴씩 묶어 추출하는 파이프라인. 추출 게이트(판정 LLM + 기존 기억과의 유사도 0.85 중복 필터)가 저장 전에 오염을 차단하고, 실패 시 커서를 옮기지 않아 재시도가 멱등입니다.',
          en: 'Conversation text is never replicated — the pipeline re-reads the source store past a cursor and extracts in N-turn batches. The extraction gate (a judge LLM plus a 0.85-similarity duplicate filter against existing memories) blocks contamination before storage, and the cursor holds back on failure so retries stay idempotent.',
        },
        mermaidFilePath: {
          ko: '/architecture/agent-memory/ingest-pipeline.mmd',
          en: '/architecture/agent-memory/ingest-pipeline-en.mmd',
        },
      },
    ],
  },
  featured: true,
  order: 6,
  scope: 'company',
} satisfies Project;

export default project;
