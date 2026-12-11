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
    ko: '에이전트가 턴·세션을 넘어 사용자 맥락을 유지하도록 하는 독립 사용자 기억 서비스입니다. 현재 대화를 토큰 예산 안에서 원문 또는 압축본으로 제공하는 단기 컨텍스트(STM)와, 사용자 취향·지난 대화를 저장·검색하는 장기기억(LTM)으로 분리했습니다. 개발 환경 대화 로그로 재 보니 기억을 넣은 답변의 약 20%가 오히려 나빠져, 사용자 속성은 에이전트가 직접 쓰고 지난 대화만 자동 추출하도록 재설계했습니다.',
    en: 'A standalone user-memory service that lets agents retain user context across turns and sessions. It splits into short-term context (STM), which serves the current conversation verbatim or compacted within a token budget, and long-term memory (LTM), which stores and retrieves user preferences and past conversations. On dev-environment logs about 20% of memory-injected answers got worse, so it was redesigned: the agent writes user attributes itself, and only past conversations are auto-extracted.',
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
      ko: '기억을 넣은 답변의 약 20%가 오히려 나빠짐 → 세 가설을 실측으로 기각, 원인은 자동 추출의 화자 혼동 → 저장 주체를 에이전트로 바꿔 재설계',
      en: 'About 20% of memory-injected answers got worse → three hypotheses rejected by measurement; auto-extraction was mixing up speakers → redesigned so the agent writes memories',
    },
    {
      ko: '어시스턴트 제안이 사용자 기억으로 저장돼 계속 불어남 → 저장 전 독립 판정 LLM 검증(귀속·신규성) → 오염 루프 차단',
      en: 'Assistant suggestions were stored as user memories and kept multiplying → an independent judge LLM checks attribution and novelty before storage → the loop is cut',
    },
    {
      ko: '벤치에서 검색 회상만 23% → 검색이 아니라 연동이 원인(항상 빈 결과) → 수정 후 90%',
      en: 'Search recall was only 23% on the benchmark → the integration, not search, always returned nothing → 90% after the fix',
    },
    {
      ko: '한국어 대화가 영어 기억으로 저장 → 원인은 원본 프롬프트의 영어 예시 → 프롬프트를 줄여 해결',
      en: 'Korean conversations stored as English memories → the upstream prompt’s English examples were the cause → fixed by trimming the prompt',
    },
    {
      ko: '선호·관심사·환경·교훈 4개 카테고리 기억, 에이전트용 기억 도구를 MCP로 제공',
      en: 'Four memory categories (preference, focus, context, learning), with memory tools for the agent over MCP',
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
