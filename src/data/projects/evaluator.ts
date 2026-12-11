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
    ko: '에이전트·RAG 품질을 정량 측정하는 평가 서비스의 백엔드를 단독 개발했습니다. 검색 정확도(Recall)와 생성 품질(RAGAS 계열 메트릭)을 자동 측정하고, 평가용 QnA 데이터셋 자동 생성 파이프라인까지 구축했습니다. 이후 관리자 메뉴 기획 리뉴얼을 계기로, 기존 구조를 확장하는 대신 평가 데이터셋·평가 실행·생성 프롬프트·판정 기준을 도메인으로 분리한 DB 기반 v2로 새로 설계해 v1을 대체했고, 평가를 점수에서 원인 진단·전후 비교로 넓혔습니다.',
    en: 'Sole backend developer of a service that quantifies agent and RAG quality. It automatically measures retrieval accuracy (Recall) and generation quality (RAGAS-family metrics) and includes a pipeline that generates evaluation QnA datasets. When the admin menus were re-planned, I designed a DB-backed v2 anew instead of extending the old structure, separating evaluation datasets, runs, generation prompts, and judgment criteria into their own domains; it replaced the original, and evaluation grew from scores into cause diagnosis and before/after comparison.',
  },
  techStack: ['Python', 'FastAPI', 'SQLAlchemy 2.0 (async)', 'PostgreSQL 16', 'alembic', 'pytest'],
  peekLine: {
    ko: 'RAGAS 지표를 자체 구현해 버전·프로바이더 종속을 걷어냈다',
    en: 'Reimplemented the RAGAS metrics in-house, removing version and provider lock-in.',
  },
  keyAchievements: [
    {
      ko: 'RAGAS 메트릭 경량 자체 구현 (프롬프트 규격 준수, ragas·langchain 의존을 걷어내 라이브러리 교체 없이 LLM 프로바이더 전환)',
      en: 'Reimplemented RAGAS metrics in-house (keeping prompt specifications); with no ragas or langchain dependency, LLM providers were switched without replacing a library',
    },
    {
      ko: '특정 에이전트의 검색 정확도가 이상한 것을 추적해, 답변 각주 순번을 근거 문서 id로 읽던 결함 수정 (실데이터 100건 중 97건의 근거 교정). v2에서는 각주 파싱을 지표 계산에서 뺌',
      en: 'Traced odd retrieval scores for one agent to footnote numbers being read as document IDs and fixed it (evidence corrected in 97 of 100 real records); v2 takes footnote parsing out of the metrics altogether',
    },
    {
      ko: '문서 2개짜리 인덱스로 만든 평가셋 691건이 전부 첫 문서에서만 나온 것을 결과 파일에서 발견, 문서별로 고르게 뽑도록 수정',
      en: 'Found in the output file that all 691 items generated from a two-document index came from the first document, and changed sampling to draw evenly per document',
    },
    {
      ko: '관리자 메뉴 기획 리뉴얼을 계기로 v1을 확장하지 않고 새로 설계하기로 판단, 기획 미팅에서 첫 정식 출시까지 3주 (평가 데이터셋·실행·생성 프롬프트·판정 기준 도메인 분리, FastAPI + SQLAlchemy 2.0(async) + PostgreSQL)',
      en: 'When the admin menus were re-planned, chose to design anew instead of extending v1, going from the planning meeting to the first release in three weeks (datasets, runs, generation prompts, and judgment criteria as separate domains; FastAPI + SQLAlchemy 2.0 (async) + PostgreSQL)',
    },
    {
      ko: '실행 시점 설정·판정 기준·인덱스를 값으로 저장해 과거 평가를 그대로 재현, 전역 실행 큐와 구조화된 실행 오류로 평가 이력 추적',
      en: 'Run-time config, criteria, and index are stored as values so past evaluations reproduce exactly; a global run queue and structured run errors keep the history traceable',
    },
    {
      ko: '"사람이 검수한 평가셋인데 검색이 다 못 찾는다"를 고객에게 설명할 수 있게, 놓친 행을 데이터 오류·숨은 정답 근거·중복·검색 누락으로 분류하고 판정 원문을 함께 남김. 전략·버전별 결과 비교 리포트 추가',
      en: 'To explain to clients why retrieval misses rows in a human-checked set, missed rows are classified as data error, hidden gold, duplicate, or retrieval miss, with the judged source text kept alongside; added strategy and version comparison reports',
    },
    {
      ko: '고객사가 정한 모델 배포 이름 때문에 판정이 전 행 오류로 끝난 문제를, 이름 규칙을 넓히는 대신 플랫폼에 등록된 모델 속성으로 판단하게 바꿔 해결',
      en: 'When a client-chosen model deployment name made every judgment fail, switched from name rules to the model attributes registered on the platform instead of widening the rules',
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
