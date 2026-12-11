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
      ko: '에이전트마다 전용 호출 코드가 필요 → A2A를 에이전트 자체에 붙이기로 설계 → 정적 라우터 하나로 모든 에이전트가 워커',
      en: 'Each agent needed its own calling code → designed A2A onto the agents themselves → one static router makes every agent a worker',
    },
    {
      ko: '워커를 구분할 근거는 카드 문구뿐 → 설명·사용 기준이 비었거나 예시가 3개 미만인 카드는 등록 거절',
      en: 'Card text is all that tells workers apart → cards with no description or usage criteria, or fewer than three examples, are rejected',
    },
    {
      ko: '워커 추가 시 오케스트레이터 코드 수정 없이 다음 턴부터 도구로 노출',
      en: 'New workers appear as tools from the next turn without changing orchestrator code',
    },
    {
      ko: '연쇄 호출에서 답변이 사라짐 → 워커가 호출자의 요청 ID로 스트림을 닫는 것이 원인 → 워커별 새 ID 발급',
      en: 'Answers vanished in chained calls → a worker closed the stream under the caller’s request ID → each worker gets a new ID',
    },
    {
      ko: '개발 클러스터 테스트 대화 77건으로 검증, 워커 호출 문제 8건 수정',
      en: 'Verified with 77 test conversations on the dev cluster; fixed the 8 worker-call problems found',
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
