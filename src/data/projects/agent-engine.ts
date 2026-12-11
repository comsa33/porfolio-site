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
    ko: '오픈소스 LLM 앱 개발 플랫폼을 회사 에이전트 플랫폼 제품의 편집·실행 엔진으로 재구성했습니다. 백엔드와 프론트엔드를 함께 개발하며 재구성의 방향과 설계 결정을 맡았습니다.',
    en: 'Rebuilt an open-source LLM app platform as the authoring and execution engine of the company’s agent platform product. I build both backend and frontend and made the direction and design decisions.',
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
      ko: '커스텀 fork 제품 대신 플랫폼의 엔진으로 흡수하기로 결정, 원본의 자체 로그인을 걷어내고 사용자·권한의 원본을 플랫폼 한 곳으로 모음',
      en: 'Chose to absorb the engine into the platform instead of shipping a customized fork; removed the upstream’s own login so users and permissions have one source, the platform',
    },
    {
      ko: '지원 앱 모드를 5개에서 2개로 축소, 기존 데이터가 깨지지 않게 숨김 → 가져오기 거절 → 남은 앱 처리 → 코드 제거 순으로 단계 진행',
      en: 'Cut supported app modes from five to two in stages (hide, refuse imports, handle remaining apps, remove code) so existing data keeps working',
    },
    {
      ko: '이미 실행됐을 수 있는 timeout은 재시도하지 않기로 결정, 닿지 않은 연결 실패만 한 번 재시도해 비용이 두 번 나가지 않게 함',
      en: 'Decided not to retry timeouts where the model may already have run, retrying once only connection failures that never reached it, so no call is paid for twice',
    },
    {
      ko: '실행 1건의 SQL·트랜잭션·외부 호출 수를 테스트 예산으로 고정해 성능 회귀를 CI에서 차단',
      en: 'SQL, transaction, and external-call counts of a single run are pinned as test budgets, so CI blocks performance regressions',
    },
  ],
  features: [
    'Agent & Chatflow Modes',
    'Performance Budgets in CI',
    'Direct Model Calls',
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
