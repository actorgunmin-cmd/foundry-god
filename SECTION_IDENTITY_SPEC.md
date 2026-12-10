# SECTION IDENTITY SPEC — 12구역 정체성 재설계 (by 클로드 오푸스)

원칙: 기존 바닥 텍스처·히어로 모델은 **그대로 유지**하고, 명패·소품 1개·말풍선·라우팅 규칙만 덧붙인다. 존 ID(`z1`~`z12`)도 바꾸지 않는다.

## 1. 마스터 아이덴티티 표

| # | 기존 슬롯 → **새 구역명** | 성격 (한 줄) | 전담 에이전트 | 스킬 / MCP | 실제 작업내역 | 말풍선 / 행동 | 시그니처 소품 |
|---|---|---|---|---|---|---|---|
| z1 | 북쪽 사무실 → **풀스택 개발실 "NEON DEV"** | 코드가 실제로 쓰이는 곳. 가장 빠르게 돌아간다 | 제미나이 네온 | `claude-code`, `built-in-browser`, `chrome-browser` | 72×72 초고해상도 리빌드, FOUNDRY GOD 실시간 엔진, Claude · Codex · Gemini 동시 연동 | "빌드 통과! 다음 PR" / 타이핑, 화이트보드 메모 | 화이트보드에 `72×72 REBUILD ✓` 진행바 |
| z2 | 2F CEO실 → **총사령부 "COMMAND DECK"** | 작업을 나누고 위임하는 지휘소 | CEO 젠슨황 (호위: 마린) | `delegate_task`, `orchestrator_capabilities` | AI로 해볼 만한 일 찾기, 멀티에이전트 배분 | "오푸스는 검수, 네온은 구현!" / 지휘봉으로 맵 가리키기 | 벽걸이 **위임 보드**(에이전트→스레드 화살표) |
| z3 | 크리스탈 코어실 → **설계·최종검수 코어 "OPUS CORE"** | 모든 산출물이 마지막으로 거치는 판정소 | 클로드 오푸스 | `skill-creator`, `Claude Docs`, `docs/pdf` | Opus G씬 구름 애니메이션, 이 SPEC 작성, 최종 QA | "설계 확정. 결함 0." / 크리스탈 앞에서 스캔 빔 | 크리스탈 위 **APPROVED/REJECT 홀로 도장** |
| z4 | 야외 정원·흡연장 → **컨텍스트 쿨다운 가든** | 컨텍스트 90%+ 에이전트가 대피해 /compact 하는 곳 | (공용) 과부하 에이전트 | `import-memory`, 메모리 정리 | 긴 VFX 스레드 요약, 메모리 export 정리 | "컨텍스트 93%… 잠깐 요약 좀" / 벤치에서 연기=압축 파티클 | 흡연부스 위 **컨텍스트 게이지 온도계** |
| z5 | 카페·오락실 → **모닝 브리핑 카페** | 하루 시작 브리핑과 잡학 Q&A 라운지 | 제미나이 네온 (바리스타), 순번제 | `morning`, `deep-research` | 990 PRO SSD 가격이 싼 이유, Assess X Post Credibility, 레거시 Claude 로컬 실행 여부 | "오늘의 브리핑 나왔습니다 ☕" / 커피 들고 아케이드 | 에스프레소 바 위 **MORNING BRIEF 메뉴판** |
| z6 | 화장실 WC → **토큰 리셋 룸** | rate limit·쿨다운 대기 중 짧은 휴식 | (공용) 대기 에이전트 | 쿨다운/retry, `claude-code` queue | 재시도 대기, 세션 재연결 | "429… 60초만" / 세면대에서 얼굴 씻기 | 문 위 **⏳ 쿨다운 카운트다운 사인** |
| z7 | 몬스터 던전 → **버그 토벌 던전** | 에러·실패한 툴콜을 사냥하는 전장 | 헤르메스 마린 | `code-review`, `ci_logs`, `computer-use` | 빌드 에러, 실패 테스트, Identify Both Monitors 진단 | "버그 포착! 사격 개시" / 슬라임(=에러) 처치 | 보스 제단에 **에러 카운터 현상수배판** |
| z8 | 메카 공장 → **하드웨어 랩 "RTX FORGE"** | 실물 기기·PC 부품을 해부하는 곳 | 제미나이 네온 (하드웨어 모드) | `deep-research`, `chrome-browser` | 모니터 후면 나사 사이즈, 휴대용 모니터 HDMI, 더뉴모하비 에어컨 수리비 | "M4 나사, 확인 완료" / 용접팔로 부품 조립 | 부품 스테이션에 **스펙 태그(M4·HDMI·990PRO)** |
| z9 | 모험가 여관 → **스레드 여관 (세션 숙소)** | idle 스레드가 잠들고 체크인/아웃하는 곳 | (공용) idle 에이전트 | `session_list`, `thread_organize`, `Google Drive` | 플레어유, workflows 프로젝트 보관, 완료 스레드 정리 | "Zzz… 다음 지시 대기" / 침대에서 수면, 체크아웃 시 기지개 | 카운터에 **스레드 숙박 장부(객실=스레드)** |
| z10 | 용사 훈련장 → **정밀검수 훈련장** | 프레임 단위로 노려보는 정밀 사격장 | 클로드 페이블 | `TapNow`, `computer-use`, 이미지 비교 | Fable 신발 정밀 검수, Opus AI 국소 패치 (손·신발) | "2px 어긋남. 재패치." / 과녁=프레임 조준 | 과녁 옆 **👟 신발 검수 체크리스트판** |
| z11 | 우주 발사대 → **3D·블렌더 발사장** | 3D 씬을 빌드해 쏘아 올리는 곳 | 코덱스 아스트라/솔 | `blender-walk-review`, `Higgsfield MCP`, GitHub | Astra 166종 마이크로 씬, Scene 11 Bridge Jump | "166종 렌더 발사 T-10" / 레이더 확인, 로켓 점검 | 타워에 **MICRO SCENE 166 카운터** |
| z12 | 마법 도서관·극장 → **VFX 시사실 "SHOHEI SCREEN"** | 영상 결과물을 상영하고 리뷰하는 극장 | 오푸스(감독) + 페이블 | `Higgsfield MCP`, `pptx`, `Google Drive` | 쇼헤이_공유용_1201: 로토 세 지역 확인, Scene 10 Sky Battle | "로토 3지역 OK, 상영 시작" / 영사기 가동, 좌석 착석 | 와이드스크린 상단 **NOW SHOWING: Scene 10** 마키 |

## 2. 자동 라우팅 규칙 (위에서부터 첫 매치 우선)

| 우선 | 조건 | → 구역 |
|---|---|---|
| 1 | `state ∈ {error, failed}` 또는 toolResult.isError | z7 버그 던전 |
| 2 | `contextPct ≥ 90` | z4 쿨다운 가든 |
| 3 | `state = rate_limited / waiting_retry` | z6 토큰 리셋 룸 |
| 4 | `toolName ∈ {delegate_task, orchestrator_capabilities, spawn_agent, create_threads}` 또는 agent=젠슨 | z2 총사령부 |
| 5 | `skill = morning` 또는 title ~ `/브리핑|morning/` | z5 카페 |
| 6 | `skill = import-memory` 또는 toolName ~ `/memory|compact/` | z4 쿨다운 가든 |
| 7 | `skill = blender-walk-review` 또는 title ~ `/Astra|마이크로 씬|blender|3D/` 또는 provider=codex | z11 발사장 |
| 8 | title ~ `/검수|패치|신발|손/` 또는 toolName ~ `/TapNow|screenshot/` | z10 훈련장 |
| 9 | title ~ `/Scene|로토|VFX|쇼헤이|구름/` 또는 toolName ~ `/higgsfield/i` | z12 시사실 |
| 10 | title ~ `/모니터|SSD|나사|HDMI|에어컨|모하비|GPU|RTX/` | z8 RTX FORGE |
| 11 | `skill = deep-research` 또는 title ~ `/이유|Credibility|여부|\?$/` | z5 카페 |
| 12 | `skill ∈ {skill-creator, docs, pdf}` 또는 toolName ~ `/Claude Docs/` 또는 state=reviewing & agent=오푸스 | z3 OPUS CORE |
| 13 | `state = idle` & 마지막 활동 > 10분 | z9 스레드 여관 |
| 14 | `toolName ∈ {Edit, Write, Bash, PowerShell, Read, Grep}` | z1 NEON DEV |
| 15 | fallback | 에이전트의 **홈 구역** (젠슨 z2, 오푸스 z3, 페이블 z10, 네온 z1, 아스트라/솔 z11, 마린 z7) |

- 히스테리시스: 구역 이동은 같은 조건이 **3초 이상** 유지될 때만. 1·2순위는 즉시.
- 같은 구역 동시 6명 초과 시 인접 구역 가장자리 대기열에 배치.

## 3. UX 설계

### 3-1. 맵 명패 (줌별 정보 밀도)
| 줌 | 표시 |
|---|---|
| ≤ 50% (전체뷰) | 번호 배지 + 아이콘 이모지 1개 (`⑦🐉`). 활성 에이전트 있을 때만 점 펄스 |
| 50–100% | 구역명 한 줄 + 전담 에이전트 아바타 칩(최대 2) |
| ≥ 100% | 구역명 + 에이전트 칩 + 핵심 스킬/MCP 1줄(`blender · Higgsfield`) + 진행 중 작업 수 |

- 명패 색 = 구역 액센트(z7 적, z3 청록, z12 금 …). 배경 반투명 다크, 텍스트 ≥ 11px.
- 명패는 구역 북쪽 벽 위 고정, 캐릭터·말풍선보다 z-order 아래.

### 3-2. 구역 인스펙터 카드 (구역 클릭)
```
┌ ⑫ VFX 시사실 "SHOHEI SCREEN" ─────── ✕ ┐
│ 영상 결과물을 상영하고 리뷰하는 극장      │
│ 전담: [오푸스 ●작업중] [페이블 ○대기]   │
│ 장착: [Higgsfield] [pptx] [Google Drive] │
│ ── 작업내역 ─────────────────────────── │
│ ● 로토 세 지역 확인        진행 62% ▓▓▓░ │
│ ✓ Scene 10 Sky Battle      완료          │
│ ✓ Opus G씬 구름 애니메이션  완료          │
│ ── 지금 여기 ─────────────────────────── │
│ 오푸스: Higgsfield.generate 실행 중 (14s) │
└──────────────────────────────────────────┘
```
- 작업내역 = 1장 표의 고정 항목 + 라우팅으로 이 구역에 들어온 실제 스레드(최신 5개, 클릭 시 스레드 열기).
- 데스크톱: 우측 슬라이드 패널(폭 320px). 모바일(<640px): 바텀시트, 높이 60%, 스와이프 닫기.

### 3-3. 가독성 원칙
1. 50% 전체뷰에서는 텍스트 명패 금지 — 번호+이모지만.
2. 신규 소품은 구역당 1개, 기존 히어로 모델보다 작게(≤ 히어로 높이 60%).
3. 말풍선은 화면 내 동시 최대 4개, 6초 후 페이드.
4. 인스펙터가 열려 있으면 해당 구역만 하이라이트, 나머지 맵 30% 디밍.
5. 모바일은 명패 탭 영역 ≥ 44px, 칩은 아바타만(이름 생략).
