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
    ko: '오픈소스 LLM 앱 개발 플랫폼을 회사 에이전트 플랫폼 제품의 편집·실행 엔진으로 재구성했습니다. 동시 접속 10명에 화면 로드가 57초 걸리던 시점에 넘겨받아 측정 → 수정 → 재측정을 짧게 반복했고, 백엔드와 프론트엔드를 함께 개발하며 방향과 설계 결정을 맡았습니다.',
    en: 'Rebuilt an open-source LLM app platform as the authoring and execution engine of the company’s agent platform product. I took it over when ten concurrent users meant a 57-second page load, ran short measure-fix-remeasure cycles, and build both backend and frontend while making the direction and design decisions.',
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
      ko: '합류 첫 주에 실행 처리량 5.85 → 42 TPS(같은 측정 조건, 오류 0%), 편집 화면 동시 50명에서 p95 1.5초. 실행 1건의 SQL·트랜잭션·외부 호출 수를 테스트 예산으로 고정해 성능 회귀를 CI에서 차단',
      en: 'In the first week, run throughput went from 5.85 to 42 TPS (same harness, 0% errors) and the editor held 50 concurrent users at p95 1.5s. SQL, transaction, and external-call counts per run are pinned as test budgets, so CI blocks regressions',
    },
    {
      ko: '고객사 환경에서 난 AI 도우미 실패의 원인(프록시가 120초에 호출을 끊음)을 찾아 모델 호출을 직접 호출로 변경. 이미 실행됐을 수 있는 timeout은 재시도하지 않고, 닿지 않은 연결 실패만 한 번 재시도해 비용이 두 번 나가지 않게 함',
      en: 'Traced AI-assistant failures at a client site to a proxy cutting calls at 120s and moved model calls to direct calls. Timeouts where the model may already have run are not retried; only connection failures that never reached it are retried once, so no call is paid for twice',
    },
    {
      ko: '별도 IDE 서버로 나가야 하던 코드 편집을 제품 안으로 옮김. 코드·데이터 파일의 원본을 엔진에 두고 편집·시험 호출·배포를 한 화면에서, 인증 세션과 노출 경로는 하나로',
      en: 'Moved code editing, which sent users out to a separate IDE server, into the product: the engine now holds the code and data files, editing, test calls, and deploys share one screen, and there is one auth session and one exposed path',
    },
    {
      ko: '실행이 끝나야 채워지던 트레이싱을 실시간 보기로, 중지해도 계속 돌던 실행을 고침. 화면마다 달랐던 모델 선택 UI를 하나로 통일',
      en: 'Tracing that filled in only after a run ended became a live view, and runs that kept going after Stop now stop. Three different model pickers became one',
    },
    {
      ko: '커스텀 fork 제품 대신 플랫폼의 엔진으로 흡수하기로 결정. 원본의 자체 로그인을 걷어내 사용자·권한의 원본을 플랫폼 한 곳으로 모으고, 지원 앱 모드를 5개에서 2개로 줄임',
      en: 'Chose to absorb the engine into the platform instead of shipping a customized fork: removed the upstream’s own login so users and permissions have one source, and cut supported app modes from five to two',
    },
    {
      ko: '고객사 개발자 교육에서 5시간 실습 강의 진행',
      en: 'Taught a five-hour hands-on session at a client developer training',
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
