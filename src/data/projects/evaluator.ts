import type { Project } from '@/types';

const project = {
  id: 'evaluator',
  title: {
    ko: 'RAG/Agent 품질 평가 서비스',
    en: 'RAG/Agent Quality Evaluation Service',
  },
  shortDescription: {
    ko: '검색 정확도·생성 품질을 정량 측정하는 벤치마크 자동화 (백엔드 단독 개발)',
    en: 'Automated benchmarking of retrieval accuracy and generation quality (sole backend developer)',
  },
  fullDescription: {
    ko: '에이전트·RAG 품질을 정량 측정하는 평가 서비스의 백엔드를 단독 개발했습니다. 검색 정확도(Recall)와 생성 품질(RAGAS 계열 메트릭)을 자동 측정하고, 평가용 QnA 데이터셋 자동 생성 파이프라인까지 구축했습니다. 이후 관리자 메뉴 기획 리뉴얼을 계기로, 기존 구조를 확장하는 대신 평가 데이터셋·평가 실행·생성 프롬프트·판정 기준을 도메인으로 분리한 DB 기반 v2로 새로 설계해 v1을 대체했습니다.',
    en: 'Sole backend developer of a service that quantifies agent and RAG quality. It automatically measures retrieval accuracy (Recall) and generation quality (RAGAS-family metrics) and includes a pipeline that generates evaluation QnA datasets. When the admin menus were re-planned, I designed a DB-backed v2 anew instead of extending the old structure, separating evaluation datasets, runs, generation prompts, and judgment criteria into their own domains; it replaced the original.',
  },
  techStack: ['Python', 'FastAPI', 'SQLAlchemy 2.0 (async)', 'PostgreSQL 16', 'alembic', 'pytest'],
  peekLine: {
    ko: 'RAGAS 지표를 자체 구현해 버전·프로바이더 종속을 걷어냈다',
    en: 'Reimplemented the RAGAS metrics in-house, removing version and provider lock-in.',
  },
  keyAchievements: [
    {
      ko: '특정 에이전트의 검색 정확도가 이상 → 각주 순번을 문서 id로 읽던 것이 원인 → 100건 중 97건 근거 교정, v2는 각주 파싱을 지표에서 제외',
      en: 'Odd retrieval scores for one agent → footnote numbers were read as document IDs → evidence corrected in 97 of 100 records; v2 drops footnote parsing from the metrics',
    },
    {
      ko: '문서 2개 인덱스인데 평가셋 691건이 전부 첫 문서 → 앞에서부터 가져오는 조회가 원인 → 문서별로 고르게 뽑도록 수정',
      en: 'All 691 items from a two-document index came from the first document → the query took rows from the front → sampling now draws evenly per document',
    },
    {
      ko: '관리자 메뉴 기획 리뉴얼 → v1 확장 대신 DB 기반 v2로 새로 설계하기로 판단 → 3주 만에 출시해 v1 대체',
      en: 'Admin menus re-planned → chose a new DB-backed v2 over extending v1 → released in three weeks, replacing v1',
    },
    {
      ko: '"검수한 평가셋인데 왜 검색이 다 못 찾나"는 고객 질문 → 놓친 행을 원인별로 분류 → 근거 원문과 함께 보여 주는 진단·비교 리포트',
      en: 'Clients asked why retrieval misses rows in a checked set → missed rows classified by cause → diagnosis and comparison reports with the source text alongside',
    },
    {
      ko: 'RAGAS 지표를 라이브러리 없이 자체 구현 → 라이브러리 교체 없이 LLM 프로바이더 전환',
      en: 'RAGAS metrics reimplemented without the library → LLM providers switched without replacing a library',
    },
  ],
  features: [
    'Agentic RAG Evaluator',
    'Custom Recall & Retrieval Metrics',
    'Automated QnA Generation',
    'Real-time Progress Tracking',
    'Markdown Result Visualization',
  ],
  company: {
    ko: '(주)포지큐브',
    en: 'Posicube Inc.',
  },
  period: {
    ko: '2025.12 ~ 현재',
    en: 'Dec 2025 ~ Present',
  },
  detail: {
    architecture: [
      {
        title: {
          ko: '검색 평가 실행',
          en: 'Retrieval Evaluation Run',
        },
        description: {
          ko: '전역 큐에서 슬롯을 받아 데이터셋 정합 검사 후 결과 행을 전량 선생성하고, 행별로 검색 서비스를 질의해 정답(gold)과 대조하는 흐름. 실행 시점의 설정·인덱스를 스냅샷으로 남겨 재현할 수 있습니다.',
          en: 'A run claims a global queue slot, integrity-checks the dataset, pre-creates every result row, then queries the retrieval service per row and compares against gold. The config and index are snapshotted at run time so runs can be reproduced.',
        },
        mermaidFilePath: {
          ko: '/architecture/evaluator/retrieval-run.mmd',
          en: '/architecture/evaluator/retrieval-run-en.mmd',
        },
      },
      {
        title: {
          ko: '응답 평가 실행',
          en: 'Response Evaluation Run',
        },
        description: {
          ko: '실서비스 대화 경로로 실제 질의를 보내 end-to-end 응답 품질을 측정합니다. 호출 단위 추적 ID 선저장, 폴링 타임아웃, 실패 시 근거 문서 보존으로 실패 원인을 추적할 수 있습니다.',
          en: 'Real queries go through the live conversation path to measure end-to-end response quality. Pre-stored per-call trace IDs, polling timeouts, and passage preservation on failure make failures traceable.',
        },
        mermaidFilePath: {
          ko: '/architecture/evaluator/response-run.mmd',
          en: '/architecture/evaluator/response-run-en.mmd',
        },
      },
      {
        title: {
          ko: '품질 판정',
          en: 'Quality Judgment',
        },
        description: {
          ko: 'RAGAS 계열 지표 4종을 LLM 게이트웨이로 판정하는 단계. 판정 기준을 실행 시점에 스냅샷하고 라운드를 표식해 같은 실행을 다른 기준·모델로 재판정해도 이력이 섞이지 않습니다. 판정 불가 건은 집계 모수에서 제외됩니다.',
          en: 'Four RAGAS-family metrics judged through the LLM gateway. Criteria are snapshotted at run time and rounds are marked, so re-judging the same run with different criteria or models never mixes histories; unjudgeable rows drop out of the aggregates.',
        },
        mermaidFilePath: {
          ko: '/architecture/evaluator/judgment-run.mmd',
          en: '/architecture/evaluator/judgment-run-en.mmd',
        },
      },
      {
        title: {
          ko: '평가 데이터셋 생성',
          en: 'Evaluation Dataset Generation',
        },
        description: {
          ko: '문서 저장소에서 표본을 추출해 LLM으로 QnA를 생성하고, 스키마 검증과 사람 검토를 거쳐 데이터셋에 반영하는 파이프라인. 답변에 실제로 쓰인 패시지가 정답 근거(gold)가 되어 검색 평가와 연결됩니다.',
          en: 'Samples documents, generates QnA with an LLM, and applies items to the dataset after schema validation and human review. The passages an answer actually used become its gold, linking generation to retrieval evaluation.',
        },
        mermaidFilePath: {
          ko: '/architecture/evaluator/dataset-generation.mmd',
          en: '/architecture/evaluator/dataset-generation-en.mmd',
        },
      },
    ],
  },
  featured: true,
  order: 7,
  scope: 'company',
} satisfies Project;

export default project;
