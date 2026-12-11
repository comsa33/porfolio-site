import type { Project } from '@/types';

const project = {
  id: 'agent-engine',
  title: {
    ko: '에이전트 편집·실행 엔진',
    en: 'Agent Authoring & Execution Engine',
  },
  shortDescription: {
    ko: '오픈소스 LLM 앱 개발 플랫폼을 회사 에이전트 플랫폼 제품의 엔진으로 흡수 (백엔드·프론트엔드 개발)',
    en: 'An open-source LLM app platform absorbed into the company’s agent platform product (backend and frontend)',
  },
  fullDescription: {
    ko: '오픈소스 LLM 앱 개발 플랫폼을 회사 에이전트 플랫폼 제품의 편집·실행 엔진으로 재구성했습니다. 동시 접속 10명에 화면 로드가 57초 걸리던 시점에 넘겨받아, 백엔드와 프론트엔드를 함께 개발하며 방향과 설계 결정을 맡았습니다.',
    en: 'Rebuilt an open-source LLM app platform as the authoring and execution engine of the company’s agent platform product. I took it over when ten concurrent users meant a 57-second page load, and build both backend and frontend while making the direction and design decisions.',
  },
  techStack: [
    'Python (Flask)',
    'Celery',
    'PostgreSQL',
    'Redis',
    'TypeScript/React (Next.js)',
    'Kubernetes',
    'Locust',
  ],
  peekLine: {
    ko: '커스텀 fork 제품 대신 플랫폼의 엔진으로 흡수하기로 정했다',
    en: 'Chose to absorb the engine into the platform, not to ship a customized fork.',
  },
  keyAchievements: [
    {
      ko: '성능 문제로 합류 → 병목을 측정으로 찾아 수정 → 첫 주에 실행 처리량 5.85 → 42 TPS, 편집 화면 50명 p95 1.5초',
      en: 'Joined over performance problems → found bottlenecks by measurement and fixed them → in the first week, 5.85 to 42 TPS and p95 1.5s with 50 users in the editor',
    },
    {
      ko: '고쳐도 다시 느려질 위험 → 실행 1건의 SQL·외부 호출 수를 테스트 예산으로 고정 → 성능 회귀를 CI에서 차단',
      en: 'Fixes could regress → SQL and external-call counts per run pinned as test budgets → CI blocks performance regressions',
    },
    {
      ko: '고객사 환경에서 모델 호출 실패 → 프록시가 120초에 끊는 것이 원인 → 직접 호출로 바꾸고, 이미 돌았을 수 있는 timeout은 재시도 안 함',
      en: 'Model calls failing at a client site → a proxy was cutting them at 120s → moved to direct calls, with no retry on timeouts that may already have run',
    },
    {
      ko: '코드 편집 때 사용자가 별도 IDE 서버로 나감 → 코드 원본을 엔진에 두기로 결정 → 편집·시험 호출·배포를 한 화면에서',
      en: 'Code editing sent users to a separate IDE server → decided the engine should hold the code → editing, test calls, and deploys on one screen',
    },
    {
      ko: '커스텀 fork 제품으로 둘지 고민 → 플랫폼의 엔진으로 흡수하기로 결정 → 자체 로그인 제거, 앱 모드 5개 → 2개',
      en: 'Customized fork or platform engine → chose to absorb it as the engine → upstream login removed, app modes cut from five to two',
    },
  ],
  posts: [
    {
      slug: 'taking-over-the-agent-engine',
      title: {
        ko: '넘겨받은 에이전트 편집·실행 엔진의 첫 6주',
        en: 'The first six weeks with an agent authoring and execution engine I took over',
      },
    },
  ],
  features: [
    'Agent & Chatflow Modes',
    'Performance Budgets in CI',
    'Direct Model Calls',
    'Built-in Code Editor',
    'Live Run View',
  ],
  company: {
    ko: '(주)포지큐브',
    en: 'Posicube Inc.',
  },
  period: {
    ko: '2026.10 ~ 현재',
    en: 'Oct 2026 ~ Present',
  },
  detail: {
    architecture: [
      {
        title: {
          ko: '플랫폼 안에서의 자리',
          en: 'Where the engine sits in the platform',
        },
        description: {
          ko: '로그인·권한·모델 호출은 플랫폼 서비스에 맡기고, 엔진은 편집과 실행만 맡는 구조. 최종 사용자는 대화 서비스를 거쳐서만 실행을 요청하고, 관리자는 편집 화면에서 미리보기로 실행합니다.',
          en: 'Login, permissions, and model calls belong to platform services; the engine only authors and runs. End users reach a run only through the chat service; admins run previews from the editor.',
        },
        mermaidFilePath: {
          ko: '/architecture/agent-engine/system.mmd',
          en: '/architecture/agent-engine/system-en.mmd',
        },
      },
      {
        title: {
          ko: '실행 한 건의 흐름',
          en: 'One run, end to end',
        },
        description: {
          ko: '그래프형(Chatflow) 실행이 작업 큐를 거쳐 실행 엔진에서 돌고, 노드 이벤트가 스트림으로 돌아오는 흐름. 모델이 이미 돌았을 수 있는 timeout은 자동으로 다시 보내지 않습니다.',
          en: 'A graph (Chatflow) run goes through the job queue to the execution engine, and node events stream back. A timeout where the model may already have run is not retried automatically.',
        },
        mermaidFilePath: {
          ko: '/architecture/agent-engine/run-sequence.mmd',
          en: '/architecture/agent-engine/run-sequence-en.mmd',
        },
      },
    ],
  },
  featured: true,
  order: 2,
  scope: 'company',
} satisfies Project;

export default project;
