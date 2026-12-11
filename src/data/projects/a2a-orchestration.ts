import type { Project } from '@/types';

const project = {
  id: 'a2a-orchestration',
  title: {
    ko: 'A2A 멀티에이전트 오케스트레이션',
    en: 'A2A Multi-Agent Orchestration',
  },
  shortDescription: {
    ko: '목적별 에이전트를 A2A 워커로 나누고 오케스트레이터가 골라 부르는 구조',
    en: 'Purpose-built agents split into A2A workers that an orchestrator picks from',
  },
  fullDescription: {
    ko: '실행 런타임의 에이전트들이 A2A v1.0(JSON-RPC)으로 서로를 부를 수 있게 런타임 쪽 A2A 서버·Agent Card 레지스트리·카탈로그를 설계·구현했습니다. 목적마다 따로 만들던 RAG·첨부 검색·웹검색 에이전트를 작은 워커로 나누고, 워커의 Agent Card를 LLM 도구로 바꿔 부르는 참조 오케스트레이터를 직접 만들어 검증했습니다. 채팅 엔진 팀이 이 루프를 대화 서비스의 정식 기능으로 옮겼습니다.',
    en: 'Designed and built the runtime side of A2A v1.0 (JSON-RPC) calls between agents: the A2A server, the Agent Card registry, and the catalog. I split RAG, attachment-search, and web-search agents, once built per purpose, into small workers and built a reference orchestrator, which turns its workers’ Agent Cards into LLM tools, to prove the loop. The chat-engine team then moved that loop into the chat service as the shipped feature.',
  },
  techStack: ['Python', 'FastAPI', 'A2A v1.0 (JSON-RPC)', 'Redis', 'SSE', 'LLM Tool Calling'],
  peekLine: {
    ko: '워커를 붙여도 오케스트레이터는 그대로, 다음 턴부터 카드로 잡힘',
    en: 'Adding a worker changes nothing in the orchestrator; its card is picked up next turn.',
  },
  keyAchievements: [
    {
      ko: '정적 라우터 하나로 모든 에이전트에 A2A 엔드포인트 제공 (에이전트별 API 등록 불필요)',
      en: 'One static router gives every agent an A2A endpoint, with no per-agent API registration',
    },
    {
      ko: 'Agent Card 레지스트리·카탈로그 설계, 설명·사용 기준이 비었거나 예시가 3개 미만인 카드는 등록 거절',
      en: 'Designed the Agent Card registry and catalog; cards with no description or usage criteria, or fewer than three examples, are rejected',
    },
    {
      ko: '워커 추가 시 오케스트레이터 코드 수정 없이 다음 턴부터 도구로 노출',
      en: 'New workers appear as tools from the next turn without changing orchestrator code',
    },
    {
      ko: '호출 상태를 저장하지 않는 HMAC 서명 task_id, 워커별 요청 ID 분리로 연쇄 호출 답변 유실 해결',
      en: 'Stateless HMAC-signed task_id, and per-worker request IDs that fixed lost answers in chained calls',
    },
    {
      ko: '개발 클러스터 테스트 대화 77건으로 검증, 워커 호출 문제 8건(필요한 워커를 안 부름·인자 오류)은 워커나 프롬프트 한 곳 단위로 수정',
      en: 'Verified with 77 test conversations on the dev cluster; the 8 worker-call problems (a needed worker not called, wrong arguments) were each fixed in one worker or one prompt',
    },
  ],
  posts: [
    {
      slug: 'splitting-agents-into-workers',
      title: {
        ko: '목적별 에이전트를 A2A 워커로 쪼갠 오케스트레이터',
        en: 'An orchestrator that splits purpose-built agents into A2A workers',
      },
    },
    {
      slug: 'allowed-to-worker-agent-ids',
      title: {
        ko: 'allowed_agent_ids 가 worker_agent_ids 가 되기까지',
        en: 'How allowed_agent_ids became worker_agent_ids',
      },
    },
  ],
  features: [
    'A2A v1.0',
    'Agent Card Registry',
    'Dynamic Tool Catalog',
    'Stateless Signed Task IDs',
    'Parallel Worker Calls',
  ],
  company: {
    ko: '(주)포지큐브',
    en: 'Posicube Inc.',
  },
  period: {
    ko: '2026.07 ~ 현재',
    en: 'Jul 2026 ~ Present',
  },
  featured: true,
  order: 5,
  scope: 'company',
} satisfies Project;

export default project;
