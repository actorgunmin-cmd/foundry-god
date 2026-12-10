import { guardedRender } from './renderGuard.js';
// FOUNDRY GOD · The night shift. No assets, network requests or DOM work at import time.
import { drawHudPlaque } from './hud9slice.js';
export const PHASE_META = {
  thinking: { label: '추론', icon: '✦', color: '#d4acff' },
  tool_call: { label: '도구 호출', icon: '⚙', color: '#ffca76' },
  coding: { label: '코딩', icon: '⌨', color: '#85e6ac' },
  search: { label: '탐색', icon: '⌕', color: '#80dbff' },
  debug_combat: { label: '버그 전투', icon: '⚔', color: '#ff8884' },
  ship_deploy: { label: '배포', icon: '★', color: '#ffe588' }
};
export const CAMERA_ANGLES = {
  isometric: { label: '등각', short: 'ISO', icon: '◇' },
  side_scroller: { label: '횡스크롤', short: 'SIDE', icon: '⇥' },
  first_person: { label: '1인칭', short: 'POV', icon: '⊙' },
  low_angle: { label: '앙각', short: 'LOW', icon: '△' },
  birds_eye: { label: '수직 항공', short: 'TOP', icon: '⊞' },
  letterbox_cutin: { label: '시네마 컷인', short: 'CUT', icon: '▰' }
};
const angles = Object.keys(CAMERA_ANGLES);
const inks = {
  ember: ['#201323','#573044','#ee6658','#ffdf92'],
  moss: ['#102327','#28534c','#8fb768','#ffdf83'],
  violet: ['#19152e','#413768','#ae81df','#ffdcaa'],
  tide: ['#0e1c34','#294f70','#52bac6','#c4f5d6'],
  rose: ['#2b1731','#603750','#e78398','#ffe7ba'],
  brass: ['#231b26','#574436','#d09b58','#ffeb9c'],
  neon: ['#0c1c26','#204440','#55d593','#cdf598'],
  ice: ['#172039','#3c527b','#8abfe8','#f0e4c9'],
  rust: ['#251b23','#643e34','#ed9568','#fff1aa'],
  cosmic: ['#171530','#37365d','#7f99e5','#ffd4ef']
};
const emblems = {
  dragon_lair:'🐉',gollum_cave:'💍',wizard_hall:'🪄',marine_bunker:'🛡',chess_palace:'♞',
  matrix_rain:'⌨',blacksmith_forge:'⚒',space_orbit:'🪐',noir_detective:'🔎',zen_garden:'🌿',
  portal_summon:'🌀',cyber_terminal:'▣',library_candles:'🕯',dungeon_torch:'🗝',rocket_pad:'🚀',
  boss_bridge:'🧙',cinema_set:'🎬',submarine_sonar:'⚓',rain_stop:'☂',ramen_stall:'🍜',
  chalk_lab:'⚛',bike_lane:'🏍'
};
// Each strip is hand-authored. Columns: slug, shot, set, featured prop and motion,
// color script, Korean marquee, dialogue, and comma-separated search cues.
const strips = {
thinking: `
precious-token|5|gollum_cave|ring.hold|moss|동굴 수호자의 황금 토큰 반지|내 소중한 토큰 반지...|cave,동굴,토큰 반지,precious,token ring
sorting-hat|4|wizard_hall|hat.pulse|violet|해리 포터와 추론 배정모자|흠… 넌 재귀핀도르!|sorting hat,배정모자,기숙사
mind-palace|0|noir_detective|lens.sweep|brass|셜록의 월세 밀린 기억 궁전|범인은 전제였어.|sherlock,mind palace,셜록,기억 궁전
many-futures|2|portal_summon|eye.orbit|cosmic|닥터 스트레인지의 14,000,605번째 견적|딱 한 곳이 무료야.|strange,14000605,닥터 스트레인지,미래
chibi-lunch|3|space_orbit|bento.orbit|cosmic|압축 블랙홀의 꼬마 도시락|기억은 접고 계란은 살려!|compaction,압축,black hole,블랙홀,도시락
rain-bus|1|rain_stop|ticket.drift|tide|지브리 빗정류장의 막차 가설|우산 쓴 가설은 탑승 무료.|ghibli,지브리,정류장,빗속
midnight-noodles|0|ramen_stall|bowl.steam|rust|자정 라멘집의 국물 회의|면이 불기 전에 결론 내.|ramen,라멘,midnight,야식
einstein-board|3|chalk_lab|chalk.drift|neon|아인슈타인의 공중 칠판|중력도 잠깐 필기 중.|einstein,아인슈타인,칠판,상대성
bonfire-save|1|dungeon_torch|flame.pulse|ember|다크 소울의 생각 화톳불|착석하니 잡념도 리젠됐다.|dark souls,다크 소울,bonfire,화톳불
candle-thesis|3|library_candles|candle.drift|brass|호그와트 양초의 논문 심사|촛농으로 각주 달지 마.|hogwarts,호그와트,떠다니는 양초,floating candle
dragon-nap|3|dragon_lair|egg.pulse|rust|고대 화룡의 낮잠 복기|꿈에서도 캐시가 뜨겁군.|ancient fire dragon,고대 화룡,용의 꿈
knight-fork|4|chess_palace|knight.jump|ice|나이트의 양자 포크|두 칸 앞에서 말이 샜다.|chess,나이트,체스,분기
matrix-spoon|5|matrix_rain|spoon.bend|neon|숟가락 없는 설계 회의|잠깐, 국은 뭘로 먹지?|spoon,숟가락,매트릭스
dwarf-weight|0|blacksmith_forge|scale.swing|brass|드워프의 가설 달아 보기|망치 쪽 주장이 더 무겁네.|가설 무게,저울,weigh
zen-rake|4|zen_garden|rake.sweep|moss|모래 정원의 괄호 정리|갈퀴질 한 줄에 잡념 하나.|zen,갈퀴,명상
deep-ping|2|submarine_sonar|shell.pulse|tide|잠수함의 침묵 청취실|생각이 수심을 초과했다.|deep thought,수심,침묵
film-block|5|cinema_set|slate.snap|rose|감독님의 상상 콘티|상상인데 재촬영이야?|storyboard,콘티,상상
lost-receipt|2|noir_detective|receipt.drift|rose|영수증 뒷면의 알리바이|범행 시각에 쿠폰 썼군.|알리바이,영수증,alibi
lazy-orbit|4|space_orbit|moon.orbit|ice|달의 공전 지각 사유서|한 바퀴만 더 고민할게.|orbit,공전,지각
wizard-teapot|0|wizard_hall|pot.steam|rose|찻주전자의 예언 면접|찻잎이 연봉부터 물었다.|찻잎,teapot,예언
thread-loom|1|cyber_terminal|spool.spin|violet|실타래 스레드 뜨개방|생각 두 코를 같이 뜬다.|thread,실타래,뜨개
bridge-toll|3|boss_bridge|coin.spin|brass|회색 마법사의 통행료 딜레마|현자 할인은 없습니까?|통행료,toll,딜레마
egg-timer|0|ramen_stall|egg.jump|brass|반숙 타이머의 실존 고민|노른자는 아직 미정이야.|반숙,타이머,soft boiled
paper-crane|1|zen_garden|crane.drift|rose|학 접는 귀납법|천 번째 학도 새일까?|종이학,귀납,induction
ring-audit|2|gollum_cave|abacus.sweep|brass|동굴 회계사의 토큰 가계부|이 반지는 경비 처리야.|가계부,abacus,토큰 예산
ghost-book|1|library_candles|book.drift|violet|유령 사서의 묵독 클럽|소리 내면 저자가 깨어나.|묵독,유령 사서,silent reading
stim-coffee|5|marine_bunker|mug.steam|tide|마린의 디카페인 전술 회의|심박수만 전투 준비 완료.|디카페인,전술 회의,decaf
launch-window|4|rocket_pad|clock.spin|ice|발사 창문 닦는 천문학자|아, 그 창문 말고?|launch window,발사 창,천문
koiflow|4|zen_garden|fish.orbit|tide|비단잉어 데이터 흐름도|상류로 가면 원본인가?|비단잉어,koi,흐름도
echo-jury|2|dragon_lair|bell.pulse|violet|메아리 배심원단|전원 같은 의견이래.|메아리,배심원,echo
vending-choice|1|rain_stop|can.jump|neon|자판기 앞 이지선다|둘 다 품절이면 완벽해.|자판기,vending,이지선다
rubber-duck|0|chalk_lab|duck.hold|brass|고무 오리의 박사 심사|꽥. 좋은 지적입니다.|rubber duck,고무 오리,박사
noir-shadow|5|noir_detective|key.swing|ice|그림자의 예비 열쇠|문보다 먼저 도착했군.|그림자,예비 열쇠,shadow key
film-negative|2|cinema_set|reel.spin|brass|필름 암실의 반례 인화|반대로 보니 말이 되네.|반례,암실,negative
recursive-stairs|0|dungeon_torch|ladder.bend|moss|계단 아래 또 계단|지하 일 층이 몇 개야?|재귀,recursion,계단
qubit-coin|5|cyber_terminal|coin.spin|cosmic|큐비트 동전의 앞옆면|세워 놓으면 무승부!|qubit,큐비트,동전
moon-cheese|1|space_orbit|cheese.drift|brass|달 치즈의 구멍 추론|구멍도 무게에 넣나요?|달 치즈,구멍,moon cheese
bucket-brain|0|gollum_cave|bucket.swing|tide|동굴의 빗물 캐시|한 방울도 만료 못 해.|물통,빗물,빗방울
wand-mirror|2|wizard_hall|mirror.pulse|ice|거울 속 코드 면접|저분도 답을 모르시네.|거울,mirror,면접
train-of-thought|1|bike_lane|light.pulse|rose|생각 열차의 빨간불|급행 잡념 먼저 보낼게.|생각 열차,신호등,train of thought
empty-chair|5|chess_palace|crown.hold|brass|빈 왕좌의 리더 선거|기권한 의자가 당선됐다.|왕좌,leader election,의자
rune-bread|0|blacksmith_forge|bread.steam|rust|룬빵의 발효 가설|증명은 두 배로 부풀었다.|발효,룬빵,반죽
whale-song|4|submarine_sonar|note.drift|cosmic|고래의 저주파 브레인스토밍|요점만 불러도 삼 분.|고래,whale,저주파
forked-path|4|boss_bridge|sign.swing|moss|갈림길 표지판 위원회|왼쪽도 자기 기준 오른쪽.|갈림길,표지판,forked path
long-exposure|3|cinema_set|lens.spin|tide|장노출로 찍은 번뜩임|영감아, 삼각대 흔들지 마.|장노출,영감,exposure
clockwork-dragon|0|dragon_lair|gear.spin|brass|태엽용의 역산 수업|점심부터 거꾸로 세자.|태엽,역산,backward
overtime-broth|2|ramen_stall|spoon.sweep|ember|육수의 빅오 표기법|손님 수만큼 파를 썹니다.|빅오,복잡도,big o
archive-snow|1|library_candles|flake.drift|ice|눈 오는 기억 보관소|책갈피가 겨울잠에 들었다.|기억 보관소,겨울잠,snow archive
posterior-tea|0|zen_garden|cup.steam|violet|베이즈 찻잔의 두 번째 맛|한 모금 더, 확률 갱신.|bayes,베이즈,사후확률
parallel-monk|4|matrix_rain|bead.orbit|neon|병렬 수도승의 염주|옴… 이번엔 동시 발음.|병렬,염주,parallel
nosecone-hunch|3|rocket_pad|kite.drift|rose|로켓 코끝에 걸린 직감|풍향계도 고개를 끄덕여.|직감,풍향계,hunch
final-napkin|5|ramen_stall|map.snap|tide|냅킨 위 최종 설계도|계산서에 서명할 뻔했다.|냅킨,napkin,설계도
`,
tool_call: `
gauss-stim|2|marine_bunker|stim.pulse|tide|헤르메스 마린의 스팀팩 호출|메딕! 도구 하나만 더!|stimpack,스팀팩,hermes,헤르메스,gauss rifle
wand-refactor|5|wizard_hall|wand.sweep|violet|해리 포터의 리팩터 지팡이|윙가르디움 리팩토로사!|wand,윙가르디움,지팡이,refactora
crane-rental|3|cinema_set|camera.swing|brass|힉스필드 시네마 크레인 대여|카메라 올라갑니다, 감독님!|higgsfield,힉스필드,cinema crane,크레인
dwarf-anvil|0|blacksmith_forge|hammer.swing|ember|드워프 대장간의 함수 모루|인자 식기 전에 내려쳐!|blacksmith,anvil,대장간,모루,망치
shell-diver|2|submarine_sonar|shell.snap|tide|잠수부의 조개 셸 호출|셸 열었더니 진주가 떴다.|shell,셸,조개,터미널 실행
summon-socket|0|portal_summon|plug.jump|neon|소켓 소환진의 전기 기사|접지는 저승까지 했어요.|socket,소켓,플러그
file-owl|1|library_candles|letter.drift|moss|부엉이 파일 배달부|첨부가 무거워서 걸어왔어.|file read,파일 읽기,부엉이,read_file
time-clapper|5|cinema_set|slate.snap|rust|테이크 둘, 타이머 호출|컷! 초시계도 출연료 줘요.|timer,초시계,clapper
db-ladle|2|ramen_stall|ladle.sweep|rust|국자로 뜨는 데이터베이스|한 행 더요, 곱빼기로!|sql,database,쿼리,국자
forklift-call|1|rocket_pad|crate.jump|ice|의존성 지게차 호출|취급 주의, 순환합니다.|dependency,지게차,의존성
dragon-bell|3|dragon_lair|bell.swing|ember|화룡 룸서비스 초인종|불맛 추가는 무료입니다.|초인종,룸서비스,service bell
garden-pruner|4|zen_garden|shears.snap|moss|분재 가지치기 API|끝점만 살짝 잘랐어요.|prune,가지치기,endpoint
token-tong|0|gollum_cave|tongs.snap|brass|반지 전용 집게 대여소|손자국은 보증금 차감!|집게,tongs,토큰 대여
gandalf-gate|3|boss_bridge|staff.pulse|violet|간달프의 권한 승인 창구|신분증… 아, 지팡이요.|permission,권한,승인,permit
film-scan|4|cinema_set|reel.spin|rose|필름 스캐너의 한 프레임|눈 감은 픽셀 다시 찍어요.|scanner,스캐너,프레임 추출
patch-pigeon|1|rain_stop|crane.drift|tide|패치 비둘기 등기 우편|수령 도장은 발바닥으로.|apply_patch,패치 전송,등기
orbital-winch|0|space_orbit|hook.swing|cosmic|궤도 윈치로 모델 인양|무중력인데 왜 이리 무거워?|모델 로드,winch,load model
noir-dial|5|noir_detective|phone.pulse|brass|탐정의 회전식 핫라인|교환원, 함수 좀 바꿔줘요.|hotline,전화,callback
sudo-crown|5|chess_palace|crown.jump|rose|왕관 한 턴 대여권|관리자는 체크 중입니다.|sudo,관리자,왕관
matrix-jack|2|matrix_rain|plug.snap|neon|매트릭스 유선 접속식|무선은 멋이 안 살아.|connect,접속,jack in
wizard-stamp|0|wizard_hall|seal.jump|violet|마법 공증인의 도장|서명란이 개구리가 됐네.|signature,서명,공증
courier-boost|1|bike_lane|parcel.jump|ember|퀵 기사 웹훅 특송|착불은 402입니다.|webhook,웹훅,특송
terminal-mount|2|cyber_terminal|disk.spin|ice|플로피 승강장 마운트|찰칵, 이번엔 앞면이야.|mount,마운트,디스크
torch-probe|2|dungeon_torch|torch.pulse|rust|횃불 들고 헬스체크|살아 있으면 벽을 두드려.|healthcheck,헬스체크,probe
radar-ping|4|submarine_sonar|dish.spin|neon|해저 핑퐁 서비스|퐁은 상대가 내는 겁니다.|ping,레이더,퐁
chalk-calculator|3|chalk_lab|abacus.sweep|ice|공중 주판 계산 대행|중력값은 별도예요.|calculator,계산기,주판
forge-press|1|blacksmith_forge|seal.jump|brass|주물 공장의 포맷 프레스|들여쓰기 네 칸 압착!|format,formatter,포맷
portal-bucket|4|portal_summon|bucket.orbit|cosmic|클라우드 양동이 소환|구름에 손잡이가 있었군.|bucket,클라우드,스토리지
bento-pack|0|space_orbit|bento.snap|rose|도시락 압축 포장기|김은 무손실로 눌렀습니다.|compress,pack,압축 도구
snitch-fetch|1|wizard_hall|snitch.drift|brass|빗자루 타고 스니치 페치|잡았으니 응답은 200!|fetch,스니치,빗자루,snitch
brew-kettle|3|ramen_stall|pot.steam|moss|주전자 패키지 추출기|설치가 우러나고 있어요.|brew,설치,package install
shutter-capture|5|cinema_set|camera.snap|tide|셔터 요정의 화면 캡처|버그도 웃어 주세요.|screenshot,화면 캡처,스크린샷
`,
coding: `
broom-loop|1|wizard_hall|broom.sweep|rose|해리의 빗자루 반복문|한 바퀴에 한 줄씩!|harry potter,해리 포터,broom,반복문
anvil-types|0|blacksmith_forge|ingot.jump|brass|모루 위 타입 단조|이 철은 강타입입니다.|type,타입,단조
matrix-weave|2|matrix_rain|spool.spin|neon|초록비로 짜는 함수|젖은 코드는 널어서 말려.|matrix code,코드 비,함수
stock-reducer|2|ramen_stall|bowl.steam|ember|리듀서 육수 졸이기|반환값이 한 숟갈 남았다.|reduce,reducer,리듀서
chess-method|4|chess_palace|knight.jump|ice|기사단의 메서드 오버라이드|상속받은 말은 옆으로 뛴다.|override,상속,메서드
bonsai-ast|4|zen_garden|shears.snap|moss|구문 트리 분재 교실|괄호 가지에 새순이 났다.|ast,구문 트리,parser
starlight-seam|0|space_orbit|needle.swing|cosmic|별자리 모듈 바느질|오리온의 허리띠를 임포트!|module,모듈,import
noir-ink|5|noir_detective|pen.sweep|brass|만년필의 익명 함수|이름을 쓰면 계약 위반.|anonymous,익명,lambda
dragon-getter|3|dragon_lair|egg.hold|rust|용알 게터의 부화일|세터로 건드리면 물어요.|getter,setter,접근자
boiler-hooks|1|blacksmith_forge|hook.swing|rust|증기 훅 조립 라인|갈고리 순서는 바꾸지 마.|hook,훅,useeffect
library-index|0|library_candles|tab.snap|violet|사서의 인덱스 손뜨개|쪽수도 영부터 셉니다.|index,색인,인덱스
cinema-cut|5|cinema_set|shears.snap|rose|편집실의 데드 코드 컷|삭제 장면은 감독판에.|dead code,데드 코드,삭제
sea-buffer|4|submarine_sonar|float.drift|tide|부표 사이 링 버퍼|끝 부표가 첫 부표였네.|buffer,버퍼,ring buffer
brick-builder|0|dungeon_torch|brick.jump|moss|던전 벽돌 빌더 패턴|벽 하나에 생성자 셋.|builder,빌더,생성자
wizard-curry|2|wizard_hall|pot.steam|brass|커링 마법사의 카레 솥|인수는 한 스푼씩 넣게.|currying,커링,카레
terminal-tabs|5|cyber_terminal|ruler.sweep|ice|탭 장인의 네 칸 자|스페이스 길드가 찾아왔다.|indent,들여쓰기,공백
biker-async|1|bike_lane|parcel.drift|rose|비동기 배달원의 우회전|기다리는 동안 한 건 더.|async,await,비동기
strange-generics|3|portal_summon|prism.orbit|violet|제네릭 차원의 수정체|타입 T 손님 들어오세요.|generic,제네릭,template
bridge-adapter|1|boss_bridge|plug.snap|ice|다리 난간 어댑터 공사|난쟁이 규격도 맞습니다.|adapter,어댑터,interface
thread-solder|0|marine_bunker|coil.pulse|tide|마린의 락 납땜|한 번에 한 명만 지져.|mutex,lock,뮤텍스
rocket-stream|3|rocket_pad|pipe.pulse|ember|연료 파이프 스트림|역압 걸리면 꼭지 잠가.|stream,파이프,backpressure
duck-test|4|chalk_lab|duck.jump|brass|오리 단위 테스트 학교|한 마리씩 꽥 해 봐.|unit test,단위 테스트,assert
rain-css|1|rain_stop|umbrella.swing|tide|우산 가게 반응형 CSS|폭 줄이니 접이식이네.|css,반응형,stylesheet
ring-serialize|5|gollum_cave|ring.spin|moss|절대반지 직렬화 공방|동그라미를 한 줄로요?|serialize,직렬화,json
`,
search: `
zelda-chest|0|dungeon_torch|chest.snap|brass|젤다의 황금 상자 열람|따다다단! 경로 찾았다!|zelda,젤다,golden chest,황금 상자
holmes-trace|2|noir_detective|lens.sweep|brass|셜록의 로그 발자국|탭 자국이 왼발이군.|trace,로그 추적,발자국
library-grep|3|library_candles|book.drift|violet|공중 서가의 그렙 사다리|맞는 줄만 빛나라!|grep,본문 검색,서가
sub-wreck|4|submarine_sonar|dish.spin|tide|침몰한 문서의 소나 탐색|핑! 목차가 대답했다.|sonar,소나,침몰
bus-timetable|1|rain_stop|map.snap|ice|막차 시간표의 이진 탐색|가운데 정류장부터 봐.|binary search,이진 탐색,시간표
dragon-hoard|2|dragon_lair|coin.spin|rust|용의 금화 더미 인덱싱|동전 밑에 README가!|hoard,보물 더미,readme
satellite-scan|4|space_orbit|dish.sweep|cosmic|궤도 위성의 전역 검색|검색 범위가 행성 전체.|global search,전역 검색,위성
candle-fiche|5|cinema_set|reel.spin|rose|마이크로필름의 잃어버린 컷|세 프레임 전으로 감아.|microfilm,마이크로필름,프레임 검색
hat-lookup|0|wizard_hall|hat.jump|moss|모자 속 해시맵 조회|토끼 대신 키가 나왔다.|hashmap,lookup,해시맵
token-sniff|5|gollum_cave|ring.pulse|moss|골룸의 토큰 냄새 추적|방금 쓴 토큰 냄새야.|토큰 추적,냄새,sniff
fossil-query|0|chalk_lab|bone.hold|brass|커밋 화석 발굴대|이 주석은 중생대 겁니다.|git blame,화석,history
lane-blink|1|bike_lane|sign.sweep|neon|네온 골목 퍼지 검색|철자 틀려도 이쪽이래.|fuzzy,퍼지,골목
chess-bfs|4|chess_palace|pawn.jump|ice|체스판 너비 우선 순찰|앞줄부터 출석 부를게.|bfs,너비 우선,순찰
portal-door|2|portal_summon|key.orbit|violet|포털 백과의 역링크|들어온 문이 나를 찾네.|backlink,역링크,reference
garden-root|4|zen_garden|rake.sweep|moss|뿌리부터 찾는 경로|지렁이가 심볼릭 링크야.|root path,뿌리,symlink
marine-scope|2|marine_bunker|lens.pulse|ice|마린 조준경의 심볼 찾기|동명이인 함수가 셋이다.|symbol,심볼,정의 찾기
forge-sieve|1|blacksmith_forge|sieve.swing|ember|대장간 로그 체질|경고만 체에 남았군.|filter,필터,체질
rocket-beacon|3|rocket_pad|light.pulse|rust|발사대의 버전 비콘|최신판이 깜빡거린다.|version,버전,비콘
noodle-menu|0|ramen_stall|receipt.drift|rose|라멘 메뉴판 전문 검색|매운맛에도 별칭이 있어.|full text,전문 검색,메뉴
matrix-regex|5|matrix_rain|net.sweep|neon|정규식 나비채|별표를 너무 많이 잡았어.|regex,정규식,정규 표현식
`,
debug_combat: `
fire-breath|3|dragon_lair|flame.pulse|ember|고대 파이어 드래곤의 브레스 디버깅|재현됐다! 눈썹도 탔다!|dragon breath,브레스,파이어 드래곤,ancient fire dragon
hermes-gauss|1|marine_bunker|rifle.pulse|tide|헤르메스 마린 가우스 소총 제압|스팀팩 한 방, 버그 영 개!|gauss,가우스,starcraft,스타크래프트,hermes,헤르메스
shall-not-pass|3|boss_bridge|staff.jump|violet|간달프의 실패 테스트 검문소|YOU SHALL NOT PASS!|gandalf,간달프,shall not pass,실패 테스트
bullet-time|5|matrix_rain|bullet.drift|neon|매트릭스 불릿타임 중단점|총알도 한 줄씩 진행해.|bullet time,불릿타임,breakpoint,중단점
akira-slide|1|bike_lane|wheel.spin|rose|아키라 바이크의 크래시 슬라이드|넘어지기 직전에 캡처!|akira,아키라,bike slide,바이크
null-knight|0|chess_palace|knight.jump|ice|널 기사의 빈 갑옷 결투|투구 열었더니 undefined.|null,널 포인터,undefined
stack-kraken|2|submarine_sonar|coil.bend|tide|스택 크라켄의 여덟 호출|맨 위 촉수부터 풀어!|stack overflow,스택,크라켄
race-flag|4|bike_lane|flag.snap|ember|레이스 컨디션의 사진 판독|두 스레드가 동시 우승!|race condition,경쟁 상태,동시 쓰기
curse-cleanse|2|wizard_hall|wand.sweep|violet|저주받은 캐시 정화식|어제의 개구리가 또 떴다.|stale cache,캐시 무효화,저주
leak-bucket|0|gollum_cave|bucket.swing|moss|동굴 메모리 누수 배수반|반지는 놔두고 물만 퍼!|memory leak,메모리 누수,누수
flaky-toast|5|ramen_stall|bread.jump|rust|플레이키 토스트 결전|오늘만 덜 구워졌어.|flaky,플레이키,간헐적
offby-pawn|4|chess_palace|pawn.jump|brass|한 칸 넘긴 폰의 항소|끝 칸도 세셨나요?|off by one,오프바이원,경계값
deadlock-duel|0|blacksmith_forge|tongs.snap|ember|교착 집게의 악수 결투|먼저 놓으면 끝납니다.|deadlock,교착,데드락
nan-ghost|5|chalk_lab|chalk.bend|ice|NaN 유령의 수학 보충|본인과도 안 같대요.|nan,숫자 오류,not a number
segfault-gate|2|dungeon_torch|shield.pulse|rust|세그폴트 지하 검문소|이 주소는 폐가입니다.|segfault,세그폴트,잘못된 주소
merge-conflict|1|boss_bridge|sign.bend|moss|외나무다리 머지 결투|두 분 다 본인이 원본?|merge conflict,머지 충돌,병합 충돌
timeout-ram|3|rocket_pad|clock.spin|rose|타임아웃 로켓 카운트다운|영 초가 먼저 퇴근했다.|timeout,시간 초과,타임아웃
phantom-frame|5|cinema_set|slate.snap|brass|유령 프레임의 삭제 소동|컷 했는데 아직 움직여.|dropped frame,프레임 드롭,잔상
overflow-portal|3|portal_summon|prism.pulse|cosmic|오버플로 차원의 문턱|최댓값 너머는 지하실!|integer overflow,오버플로,정수 범위
console-roach|2|cyber_terminal|bug.jump|neon|콘솔 밑 바퀴버그 소탕|로그 켜니까 도망간다.|console error,콘솔 오류,바퀴벌레
moon-rollback|4|space_orbit|moon.orbit|ice|달 궤도 회귀 버그|어제 고친 운석이 왔어.|regression,회귀 버그,재발
rain-umbrella|1|rain_stop|umbrella.snap|tide|예외 폭우의 우산 방패|우산 밖 예외는 다시 던져.|exception,예외,catch
`,
ship_deploy: `
spacex-landing|3|rocket_pad|booster.jump|ice|스페이스X 부스터의 수직 퇴근|다리 펴! 운영계 바닥이다!|spacex,스페이스x,booster,부스터,landing
gold-release|0|dungeon_torch|chest.snap|brass|젤다의 골든 릴리스 상자|이번엔 빈 병이 아니야!|gold release,골든 릴리스,젤다
canary-bird|1|rain_stop|bird.drift|moss|카나리아 선발대 첫차|승객 오 퍼센트만 타세요.|canary,카나리아,점진 배포
blue-green|4|zen_garden|bridge.snap|tide|청록 연못의 블루그린 개통|잉어들아, 건너편이야!|blue green,블루그린,트래픽 전환
dragon-sign|3|dragon_lair|seal.jump|ember|화룡의 불도장 출고식|서명은 위조해도 탄내는 못 해.|sign release,불도장,출고
docker-whale|4|submarine_sonar|crate.drift|tide|고래 등에 컨테이너 선적|숨 쉬러 뜨면 배포 완료.|docker,도커,컨테이너
premiere-night|5|cinema_set|reel.spin|rose|운영 서버 심야 개봉|스포 금지, 로그는 공개!|premiere,개봉,production
owl-tag|1|library_candles|letter.drift|brass|부엉이의 릴리스 노트 낭독|야행성 구독자부터 갑니다.|release notes,릴리스 노트,공지
galaxy-tag|0|space_orbit|flag.snap|cosmic|위성에 꽂는 버전 태그|이 별은 이제 v1.0!|git tag,버전 태그,태깅
ramen-service|2|ramen_stall|bowl.steam|rust|첫 손님의 운영계 라멘|실서비스 국물 나갑니다.|go live,서비스 개시,첫 손님
portal-rollout|2|portal_summon|scroll.snap|violet|마법 양피지 롤아웃|진짜로 굴리시면 됩니다.|rollout,롤아웃,양피지
hermes-parade|1|marine_bunker|flag.swing|ice|헤르메스 마린의 패치 귀환식|패치 노트만큼 행진해!|patch day,패치 데이,귀환
forge-medal|5|blacksmith_forge|medal.spin|brass|대장장이의 골드 마스터 훈장|이 빌드에 금박 입혀!|gold master,골드 마스터,훈장
hat-graduate|3|wizard_hall|hat.drift|violet|배포 마법학교 학사모 발사|모자가 먼저 프로덕션행!|졸업,학사모,graduation
bridge-green|0|boss_bridge|light.pulse|moss|간달프의 초록불 개통식|오늘은 통과해도 좋다!|greenlight,초록불,통과
akira-delivery|5|bike_lane|parcel.hold|rose|아키라의 무정차 납품|영수증은 타이어 자국으로.|delivery,납품,퀵 배포
`
};
export const MICRO_SCENES = Object.fromEntries(Object.entries(strips).map(([phase, strip]) => [
  phase, strip.trim().split('\n').map(row => {
    const [id, shot, archetype, prop, ink, title, quip, cues] = row.trim().split('|');
    return { id, phase, title, icon: emblems[archetype], angle: angles[+shot], archetype,
      palette: [...inks[ink]], quip, prop, keywords: cues.split(',').map(s => s.trim()).filter(s => s.length > 1) };
  })
]));
const collection = Object.values(MICRO_SCENES).flat();
export function getAllMicroScenes() { return collection.slice(); }
const poolFor = phase => Object.hasOwn(MICRO_SCENES, phase) ? MICRO_SCENES[phase] : collection;
const hash = s => {
  let n = 2166136261;
  for (const c of String(s)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return (n ^ n >>> 16) >>> 0;
};
const normalize = s => String(s ?? '').normalize('NFKC').toLowerCase().replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1').replace(/[_.,-]+/g, ' ').replace(/\s+/g, ' ').trim();
const cuesByScene = new Map(collection.map(s => [s, s.keywords.map(normalize)]));
export function pickMicroScene(phase, seed = 0, hintText = '') {
  const pool = poolFor(phase), hint = normalize(hintText), words = ' ' + hint.replace(/[^a-z0-9 ]/g, ' ') + ' ', n = hash(seed);
  if (hint) {
    let best = 0, ties = [];
    for (const s of pool) {
      let score = 0;
      for (const cue of cuesByScene.get(s)) {
        const latin = /^[a-z0-9 ]+$/.test(cue);
        const match = latin ? words.includes(' ' + cue + ' ') : hint.includes(cue);
        if (match) score += 4 + Math.min(18, cue.length);
      }
      if (score > best) { best = score; ties = [s]; }
      else if (score && score === best) ties.push(s);
    }
    if (ties.length) return ties[n % ties.length];
  }
  return pool[n % pool.length];
}
export function getRandomMicroScene(phase = null) {
  const pool = poolFor(phase);
  return pool[Math.floor(Math.random() * pool.length)];
}

// Character cels. Dots are transparent. Fixed pigments keep faces, scarf stripes,
// brass and hot steel recognizable under each set's four-color lighting rig.
const cels = {
  dragon: `..x.......................x
..xrx......x.............xrx
..xrrx....xrx......x....xrrx
.xrorrx..xrrx.....xkx..xrorx
.xroorrxxrrrx....xggkx.xrorx
xrorrkrrrrrrx..xxggggxxxrrrx
xrrkk..xrrrxxxgggggkkgxxxxx
xkk.....xrrxgggogggwwgkkwwx
.........xgggggogggkgggggxx
..xx....xgggooggxxggggggggx
.xggxxxxgggooggx..xwxwxwxx
..xgggggggooggxx....xrrrx
...xxggggggggkx......xxx
.....xxgkgggggkx
.......xggxxgggx
......xgggx.xgggx
......xwwwx.xwwwx`,
  gollum: `......xxxxxx
....xxkssskkx
...xkssksksssx
.xxsppsssssppssxx
xssspwwssspwwsssx
.xsswwxwsswxwwsx
..xsswwskkswwsx
...xspssssspsx
....xsskxxssx
.....xxssskx
....xskssskx
...xsxssksksx
..xsxxskksxxsx
.xssxkkkkkx.xssx
.xpsxkkkkkkxxssx
..xxssxxkkssxxx
..xssx..xkssx
.xsssx..xsssx
.xxxx....xxxx`,
  harry: `.....xxxxxxx
...xxhhhhhhhxx
..xhhhhhhkhhhhx
..xhhhhhhsxhkhx
..xhhsphssshhsx
..xsxxxssxxxssx
..xxwsxwwxwsxxx
...xxxxssxxxxsx
....xssspssssx
.....xxssskxx
....xrrrooorx
...xhhrrroohhx
..xhchwwrrohhcx
.xhhxhwxxrohxshx
.xsxxhhwhoohxssx
..x.xhhhhrrohxx
...xhhhkkxrohx
...xxxxxxhxxxx
....xkkx.xkkx
...xxxx..xxxxx`,
  marine: `........xxxxx
......xxcccccx
.....xccwwwwccx
....xckogggogckx
...xckkoggwogkkx
....xccccccckkx
..xxxxkwwkwwkxxxx
.xcwwcxkkkkkxcwwcx
xcwcccccooocccccwcx
xccccxxccocccxccccx
.xkkkxcwwwwccxkkkx
..xccxxckkkkxxcccx
..xckxckwwkkxkkccx
...xxxcxxxxcxxkkx
....xcccxxcccx
...xcckkxxkcccx
...xckkkx.xkkcx
..xxxxxxx.xxxxxx`,
  gandalf: `..........xx
.........xwx
........xwkx
.......xwwkx
......xwwwkkx
.....xwwwcckx
...xxwwcccckkxx
..xwwwwwwwwcckkx
....xkspspskx
....xwssssswwx
...xwwwspswwwx
...xcwwwwwwwcx
..xcwcwwwwwcwcxx
.xcccccwwwccwcsx
xcccccccwccwcxx
.xsxccwwwwwccx
...xcccwccwcccx
..xcccwcccwccccx
.xccccwccccwccccx
.xxxxxxxkkxxxxxxx`,
  holmes: `......xxxx
....xxooookx
...xookoookkx
..xookookookkx
.xkkokkkkooookxx
..xxxsssskkxxxx
....xspsxsskkx
....xssssspsx
.....xsskskkx
.....xkssssx
....xokxxxxox
...xookowwkookx
..xoooxowkooookx
.xookooxkooxooksx
.xssxookoookxssx
...xoookooookx
..xooooxkookokx
..xxxxkxxkkxxxx
....xkkx.xkkx
...xxxx..xxxxx`,
  dwarf: `.....xxxxxxx
...xxccwwcccx
..xccccwwccckx
.xkkkoooookkkkx
..xksssssssskkx
..xorsxssxssrox
.xroosssssoorrrx
.xrooorroooorrrx
..xrroooooorrrx
..xckrrrorrkkcx
.xsccckrrrkcwcsx
xssxxcckrkcxxsssx
.xxxkkoooookxxxx
...xkkkowokkkx
...xkkkxxkkkkx
..xxxxxx.xxxxxx`,
  neo: `.....xxxxx
...xxhhhhhx
..xhhhhhhhxx
..xhssssskhx
..xxxxsxxxx
..xkxwxkxwx
...xsssskx
....xskkx
...xhkkkhx
..xhhckhhhx
.xhhxchhxhshx
.xssxchhxxssx
..xxhchhhx
...xhchhhxx
..xhhchhhhhx
.xxxxkxxkkxxx
...xkkx.xkkx
..xxxxx.xxxxx`,
  strange: `.....xxxxxx
...xxhhhhhkx
..xwhhhhhhhwx
..xwssssskswx
...xsxssxssx
...xsspssssx
x...xshhhkx....x
xrxx.xhhhx..xxrx
.xrrxxcccxxxrrx
..xrrccooocrrx
.xrrcccoocccrrx
xrrxckckkkckxrrx
xrsxcccwcckcxsrx
.xxxccoookccxxx
..xrccccccckrx
.xrrccckkkccrrx
xrrxxxxxxkkxxxx
...xkkx.xkkx`,
  einstein: `...ww...ww...ww
..wccwwwww.wwwcw
.wwwwwwwwwwwwwwww
..wcwssspssswww
.wwcssksssksswww
..wwsxxxsxxxsww
...xspssssspsx
....xsswwwssx
.....xwwwwwx
....xwwksskwx
...xwwwrkrwwwx
..xwwwxrrxwwwwx
.xssxwwrrwwxssx
..xxwwwkkwwwxx
...xwwwkkwwwx
...xxxxkkxxxx
....xkkx.xkkx
...xxxx..xxxxx`,
  chef: `....xxxx.xxxx
...xwwwwxwwwwxx
..xwwwwwwwwwwwwx
...xwwwwwwwwwcx
....xwwwwwwwcx
....xrrrrrrrrx
....xssxssxssx
.....xsspsssx
.....xssssskx
....xwwrrrwwwx
...xwwwxrwwwcwx
..xsxwwxwwwcxssx
..xxwwwxwwwcx.xx
....xoooooookx
....xwwwwwwwcx
....xxxxkkxxxx
.....xkx..xkx`,
  astronaut: `.....xxxxxx
...xxwwwwwwxx
..xwwcccccwwwx
.xwwkccwwcckwwx
.xwwkccwccckwwx
.xwwkccccookwwx
..xwwkkkkkkwwx
...xxwwwwwwxx
..xwwcoooocwwx
.xwwcckrrkcwwwx
.xcwxccwwccxwcx
.xxxwwwoowwwxxx
...xccccccccx
...xwwcx.xwwcx
..xxxxx..xxxxx`,
  rider: `......xxxxx
....xxrrrrrxx
...xrrwwwrrrrx
..xrrrkkkkkkkx
..xrkwwccccckx
...xkcccwwkkx
....xrrrrrkx
...xrrkwkkrrx
..xrrrwwrrrrrx
.xrrxrrrrrxrrsx
.xsxxrooooxxssx
...xrrrkkrrrx
...xrrkx.xrrkx
..xxxxxx.xxxxxx`,
  keeper: `.....xxxxx
....xcccccx
...xccwwcckx
..xkkkoookkkx
...xsxssxssx
...xsspssskx
....xssssxx
...xccoooccx
..xcccwwccckx
.xsxccwcccxsx
.xxxccwcccxxx
...xkkooookx
...xcccckccx
...xkkx.xkkx
..xxxxx.xxxxx`,
  spirit: `......xx....xx
.....xckx..xckx
.....xccxxxxccx
....xccccccccccx
...xccwwccccwwccx
..xccwxwccccwxwccx
..xcccwcckkccwcccx
.xcccccwwwwwwcccccx
.xccccwwkwwkwwccccx
xccccwwwkwwkwwwccccx
xcccxwwwwwwwwwwxcccx
.xkcxwwkwwwwkwwxckx
..xxccwwwwwwwwccxx
...xccccccccccccx
...xkkkkxxxxkkkkx`
};
// Portable objects use their own silhouettes so a prop change survives the PiP crop.
const marks = {
 ring:'..ooo../.owkoo./ook..oo/ok...oo/oo..ook/.ooook./..kkk..',
 hat:'....kk.../...kook../..koook../..kkook../.kooxook./koooxxook/.kkkkkkk.',
 lens:'.cccc.../cw..wc../cw..kc../.cccc.../....ok../.....ok./......kk',
 eye:'...ooo.../.oowwwoo./owwgggwwo/.owgxgwo./..owgwo../...ooo...',
 bento:'..wwwwwwww../.rrrrrrrrrr./rwwxxwwggggr/rwwxxwwrgggr/rwwwwwworrwr/roooowwoowwr/.rrrrrrrrrr./..kkkkkkkk..',
 ticket:'oooooooo/owkxkxko/.owwwko./owkxkxko/oooooooo',
 bowl:'....rr.../.wwwwwwww./ororororoo/.cccccccc./..cccccc../...kkkk...',
 chalk:'.....ww/....www/...www./..www../.cwc.../cc.....',
 flame:'....o..../..r.oo.../..rroor../.rrooorr./.roowwor./rroowwoor/.rooowor./..rrror..',
 candle:'...o.../..owo../...k.../..www../..wcw../..wcw../.ooooo.',
 egg:'..ww../.wwww./.wwwcw/wwwwwc/wwwccc/.cccc.',
 knight:'...oo../..okoo./.ooooo./ookooo./..kooo./.koooo./.kkkkk./ooooooo',
 spoon:'...www/...www/...ck./..ck../.ck.../ck....',
 scale:'...o.../.ooooo./.k.o.k./okoooko/kk.o.kk/..ooo..',
 rake:'o.o.o.o/ooooooo/...o.../...o.../...k...',
 shell:'..o.o../.rorrro./orororo/oororoo/.ooooo./..kkk..',
 slate:'wkwkwkwk/kwkwkwkw/kkkkkkkk/kwwwwwck/kckkkcck/kkkkkkkk',
 receipt:'wwwwww/wkkwkw/wkcwww/wkkkcw/wckwkw/wwwwww/w.w..w',
 moon:'...ww../..wc.../.wcc.../.wcc.../.wccc../..wccww/...ccc.',
 pot:'...o..../..ooo.../.kkkkkk./ccwcccco/.cwcccok/..cccc..',
 spool:'.ooooo./..rrrr./.rrrrr./.rrrrr./..rrrr./.ooooo.',
 coin:'..ooo../.owooo./ookokoo/ookokoo/.oooook/..kkk..',
 crane:'....w..w./w..wc.ww./wwwwcwww./.wwwwwwwc/..ccwww../...cc....',
 abacus:'ooooooo/ogkgoko/okokgko/orokoro/okgkgko/ooooooo',
 book:'...k.../ww.k.ww/wwwwwcw/wcwwwcw/wwwcwcw/ccckccc/oo oko o'.replaceAll(' ',''),
 mug:'.wwww../.cwwcco/.cwcc.o/.ccccco/..kkk..',
 clock:'..ccc../.cwwwc./cwkwkwc/cwwkwwc/.cwwwc./..ccc..',
 fish:'..ooo..o/.oowroo./oorxrooo/.ooo oo.o'.replaceAll(' ',''),
 bell:'...o.../..ooo../.owoook/.owoo o k/ooooooo/...k...'.replaceAll(' ',''),
 can:'.wwww./.cccc./.crrc./.crrc./.cccc./.wwww.',
 duck:'....oo../...oxoo./...ooor./.oooo.../oooooo../.oooo...',
 key:'.ooo..../ok.ko.../.ooooooo/.....o.o',
 reel:'..ccc../.cxwxc./cwxcxwc/cxcwcxc/.cxwxc./..cccc.',
 ladder:'o...o/ooooo/o...o/ooooo/o...o/ooooo/o...o',
 cheese:'....ooo/..ooowo/ooooooo/owokoko/ooooooo',
 bucket:'..kkk../.k...k./wwwwwww/.ccccc./.cwccc./..ccc..',
 mirror:'..ooo../.owwco./.owcwo./.occco./..ooo../...o.../...k...',
 light:'.kkk./.krk./.kok./.kgk./.kkk./..k..',
 crown:'o..o..o/oo.oo.o/ooooooo/.orogoo/.kkkkkk',
 bread:'..ooo../.owowo./oowowoo/ooooooo/.kkkkk.',
 note:'..ooooo/..o...o/..o...o/ooo.ooo/oo..oo.',
 sign:'oooooo./owkkkoo/oooooo./..k..../..k....',
 gear:'..c.c../.ccccc./cckkkcc/.ckwkc./cckkkcc/.ccccc./..c.c..',
 flake:'w..w..w/.w.w.w./..www../wwwwwww/..www../.w.w.w./w..w..w',
 cup:'.wwwwww/..ccc.o/..cccco/...kk../.oooooo',
 bead:'..oo.oo./.o.....o/o......./o......o/.o....o./..oooo..',
 kite:'...r.../..rro../.rrroo./rrrrooo/.oorr../..or.../...k.../..k....',
 map:'wwccwww/wgkcogw/wogcggw/wwgcrow/wgkcwxw/wwccwww',
 stim:'.....ww/....wrw/...wrw./..wrw../.wwc.../.c...../k......',
 wand:'......w/.....o./....o../...o.../..o..../.k...../k......',
 camera:'..ccc..../.kkkkk.c./kccwccccc/kcxwxcckc/kccwccccc/.kkkkk...',
 hammer:'..ccc.../.cwwcc../.ccccc../...cko../..ko..../.ko...../kk......',
 plug:'.w..w./.w..w./.cccc./.cccc./..kk../...kk.',
 letter:'oooooooo/owwwwowo/oowwowwo/owwoowwo/owwwwwwo/oooooooo',
 ladle:'......c/.....c./....c../.www.../cccc.../.cc....',
 crate:'ooooooo/owkkoko/ookokko/okkokko/okokoko/ooooooo',
 shears:'w....w./.w..w../..ww.../..kk.../.o..o../o.o.ooo/.o...o.',
 tongs:'w.....w/.c...c./..c.c../...c.../..o.o../.o...o.',
 staff:'...ww../..wcw../..ooo../...o.../..oo.../..o..../..k..../.kk....',
 hook:'...c../...c../...c../w..c../.cc...',
 phone:'.kkkkk./kwwwwwk/kk...kk/...c.../.ckkkc./ccccccc',
 seal:'..ooo../.ororo./..oro../...k.../.ooooo./kkkkkkk',
 parcel:'ooowooo/okowoko/ooowooo/wwwwwww/ooowoko/ooowooo',
 disk:'ccccccc/cwwwckc/ccccccc/cwwwwwc/cwkkkwc/cwwwwwc',
 torch:'...r../..ror./.rowor/..ooo./..oko./..ok../..kk..',
 dish:'w.....w/.c...c./..ccc../...k.../..kkk../.kkkkk.',
 snitch:'ww.....ww/.ww.o.ww./..woook../...ooo...',
 broom:'......o./.....o../....o.../..ook.../.okoko../ookok.../kkok....',
 ingot:'..wwwww./.woooook/oooooook/.kkkkkk.',
 needle:'.....ww/....w.w/...cwc./..c..../.c...../c......',
 pen:'.....cc/....cwc/...cwc./..ccc../.kc..../o......',
 tab:'oooo.../owwwwoo/owwwwwk/owkkkwk/ooooook',
 float:'...r.../...w.../..rrr../.wwwww./..rrr../...k...',
 brick:'.rrrrrrr/rroooork/rrrrrrrk/kkkkkkkk',
 ruler:'......o/.....oo/....oko/...oko./..oko../.oko.../oo.....',
 prism:'...w.../..wcw../.wccrw./wccrror/ccrroog',
 coil:'.ccccc./ck....c/.ccccck/ck....c/.ccccck',
 pipe:'....ccc/....cwc/....cwc/.cccccc/cwwccck/cccckk.',
 umbrella:'...r.../..ror../.roror./rororor/...o.../.o.o.../..o....',
 chest:'.oooooo./owwoowwo/okko okko/oooo wooo/okkowkko/oooooo oo'.replaceAll(' ',''),
 bone:'....www/....wcw/...wc../..wc.../.ww..../wwc....',
 pawn:'..ooo../.owooo./..ooo../...o.../..ooo../.ooooo./kkkkkkk',
 sieve:'..ccccc./.cwcwcwc/cwcwcwcc/.ccccc../..o...../.o......',
 net:'..ccccc./.c.c.c.c/.cc.c.cc/.c.c.c.c/..ccccc./..o...../.o......',
 rifle:'.....oo......../.kkkkkccccccccc/ccwwwwkkkkkwwww/kkkckc........./..kk.kk........',
 bullet:'...www.o/wooooooo/...kkk..',
 wheel:'..kkk../.kcwck./kcwkwck/kwkkkwk/.kcwck./..kkk..',
 flag:'.woooo./.wrrrro/.wrrrr./.w...../.w...../.k.....',
 shield:'owwwwo/owccwo/owccwo/.owwo./..oo..',
 bug:'.k...k./..rrr../krkxkrk/.rrrrr./krkrkrk/.k...k.',
 booster:'...ww.../..wwwc../..wkkc../..wrrc../..wwwc../..wkwc../.kwccck./kk.rr.kk/...oo...',
 bird:'....ooo./...oxoor/.ooooo../ogogoo../.oooo.../..k.k...',
 bridge:'o.....o/oo...oo/okooook/ooooooo/o.....o',
 scroll:'oooooo./owwwwwk/.wkkwk./.wwwwk./.wkkwk./ooooooo',
 medal:'rr...rr/.rr.rr./..rrr../.ooooo./.owoko./..ooo..'
};

const floor = Math.floor, round = Math.round, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;
const mod = (v, n) => (v % n + n) % n;
const D = '#141421', K = '#222332', W = '#fff2d2', gold = '#ffc85f';
const heroOf = {
  dragon_lair:'dragon',gollum_cave:'gollum',wizard_hall:'harry',marine_bunker:'marine',
  chess_palace:'keeper',matrix_rain:'neo',blacksmith_forge:'dwarf',space_orbit:'astronaut',
  noir_detective:'holmes',zen_garden:'keeper',portal_summon:'strange',cyber_terminal:'keeper',
  library_candles:'harry',dungeon_torch:'keeper',rocket_pad:'astronaut',boss_bridge:'gandalf',
  cinema_set:'keeper',submarine_sonar:'keeper',rain_stop:'spirit',ramen_stall:'chef',
  chalk_lab:'einstein',bike_lane:'rider'
};
const palettes = new Map();
function lighting(s) {
  const key = s.palette.join('') + s.archetype;
  if (!palettes.has(key)) {
    const [bg, mid, accent, glow] = s.palette;
    const blend = (a,b,m) => '#' + [1,3,5].map(i => round(parseInt(a.slice(i,i+2),16)*(1-m)+parseInt(b.slice(i,i+2),16)*m).toString(16).padStart(2,'0')).join('');
    palettes.set(key,{bg,mid,accent,glow, far:blend(bg,mid,.55), edge:blend(mid,accent,.46),
      shade:blend(bg,D,.5), mist:blend(bg,accent,.27),
      x:'#171623',k:'#423746',h:'#302835',s:s.archetype==='gollum_cave'?'#a8aa78':'#e4ac86',
      p:s.archetype==='gollum_cave'?'#d9ce97':'#ffce9f',w:W,o:gold,r:'#db6053',
      g:s.archetype==='dragon_lair'?'#bf5547':'#96bf77',c:accent});
  }
  return palettes.get(key);
}
const patterns = new Map();
function compile(id, raw, separator) {
  const rows = raw.split(separator), spans = [];
  rows.forEach((row,y) => {
    for (let x=0; x<row.length;) {
      const c=row[x], start=x++; while (row[x]===c) x++;
      if (c!=='.' && c!==' ') spans.push([c,start,y,x-start]);
    }
  });
  patterns.set(id,{w:Math.max(...rows.map(r=>r.length)),h:rows.length,spans});
}
for (const [id, raw] of Object.entries(cels)) compile('actor/'+id,raw,'\n');
for (const [id, raw] of Object.entries(marks)) compile(id,raw,'/');
function canvasFor(ctx,w,h) {
  if (typeof OffscreenCanvas === 'function') return new OffscreenCanvas(w,h);
  const doc = ctx.canvas?.ownerDocument;
  if (doc) { const c=doc.createElement('canvas'); c.width=w; c.height=h; return c; }
  return null;
}
const stampCache = new WeakMap();
// Draw in a 224 × 136 art space. All cel origins and camera movement snap to its pixel grid.
function brush(ctx,p) {
  const rect = (x,y,w,h,c) => {ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h));};
  const poly = (col,...xy) => {
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(round(xy[0]),round(xy[1]));
    for(let i=2;i<xy.length;i+=2)ctx.lineTo(round(xy[i]),round(xy[i+1]));
    ctx.closePath();ctx.fill();
  };
  const ln = (x,y,u,v,c,b=1) => {
    ctx.strokeStyle=c;ctx.lineWidth=b;ctx.beginPath();ctx.moveTo(round(x)+.5,round(y)+.5);
    ctx.lineTo(round(u)+.5,round(v)+.5);ctx.stroke();
  };
  const oval=(x,y,rx,ry,c) => {ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(round(x),round(y),Math.max(.5,rx),Math.max(.5,ry),0,0,TAU);ctx.fill();};
  const rim=(x,y,rx,ry,c,b=1) => {ctx.strokeStyle=c;ctx.lineWidth=b;ctx.beginPath();ctx.ellipse(round(x),round(y),Math.max(.5,rx),Math.max(.5,ry),0,0,TAU);ctx.stroke();};
  const stamp=(id,x,y,z=1,flip=false) => {
    const pat=patterns.get(id); if(!pat)return;
    let cache=stampCache.get(p); if(!cache)stampCache.set(p,cache=new Map());
    if(!cache.has(id)) {
      const c=canvasFor(ctx,pat.w,pat.h), g=c?.getContext('2d');
      if(g) for(const [color,a,b,length] of pat.spans){g.fillStyle=p[color];g.fillRect(a,b,length,1);}
      cache.set(id,g?c:null);
    }
    const sprite=cache.get(id), width=round(pat.w*z), height=round(pat.h*z);
    ctx.save();ctx.translate(round(x-width/2),round(y-height));
    if(flip){ctx.translate(width,0);ctx.scale(-1,1);}
    if(sprite)ctx.drawImage(sprite,0,0,width,height);
    else {ctx.scale(z,z);for(const [c,a,b,w] of pat.spans)rect(a,b,w,1,p[c]);}
    ctx.restore();
  };
  return {ctx,p,rect,poly,ln,oval,rim,stamp};
}
function sparkle(b,x,y,c,r=2) {
  b.rect(x-r,y,r*2+1,1,c);b.rect(x,y-r,1,r*2+1,c);
}
function block(b,x,y,w,h,d) {
  const {poly,p}=b;
  poly(p.shade,x-w,y-d,x,y,x,y+h,x-w,y+h-d);
  poly(p.mid,x,y,x+w,y-d,x+w,y+h-d,x,y+h);
  poly(p.edge,x-w,y-d,x,y-2*d,x+w,y-d,x,y);
  b.ln(x-w,y-d,x,y,p.accent);b.ln(x,y,x+w,y-d,p.glow);
}
function pillar(b,x,y,w,h) {
  const {rect,p}=b;rect(x,y,w,h,D);rect(x+2,y,w-5,h,p.mid);rect(x+3,y,2,h,p.edge);
  rect(x-3,y,w+6,4,p.edge);rect(x-2,y+h-5,w+4,5,p.shade);rect(x-2,y+h-5,w+4,1,p.accent);
  for(let i=12;i<h-7;i+=13)rect(x+2,y+i,w-4,1,p.shade);
}
function columnsOfRain(b,x,y,w,h,t,seed) {
  const {rect,p}=b;
  for(let n=0;n<Math.ceil(w/7);n++) {
    const head=mod(n*29+t*(13+n%4*6)+seed,h), a=x+n*7;
    for(let j=0;j<5;j++) {
      const yy=y+mod(head-j*6,h);
      rect(a,yy,2+(n+j)%3,1,j===0?p.glow:p.edge);rect(a+(j%2)*2,yy+1,1,2,j===0?p.accent:p.mid);
    }
  }
}
function fire(b,x,y,size,t) {
  const {poly,oval,p}=b, flick=sin(t*8+x)*.19;
  oval(x,y,size*.9,size*.18,p.edge);
  poly('#be4d48',x-size*.7,y,x-size*.47,y-size,x-size*.22,y-size*.56,x+size*flick,y-size*1.65,x+size*.23,y-size*.73,x+size*.55,y-size*1.12,x+size*.73,y);
  poly('#ff9c4b',x-size*.42,y,x-size*.11,y-size*(1.12+flick),x+size*.18,y-size*.4,x+size*.37,y);
  poly('#fff1a8',x-size*.18,y,x+size*.04,y-size*.64,x+size*.18,y);
  for(let j=0;j<3;j++) b.rect(x+sin(j+t*3)*size*.45,y-size-mod(t*12+j*7,size),1,2,gold);
}
function bike(b,x,y,z,t) {
  const {ctx,oval,rect,poly,ln}=b;ctx.save();ctx.translate(round(x),round(y));ctx.scale(z,z);
  for(const a of [-13,13]){oval(a,0,7,7,D);oval(a,0,4.5,4.5,'#8996b1');oval(a,0,2,2,K);ln(a,0,a+cos(t*8)*4,sin(t*8)*4,W);}
  poly('#a73149',-20,-2,-15,-8,-3,-9,3,-13,14,-13,21,-3,16,-4,8,-2,-4,-1);
  poly('#f67166',-15,-7,-7,-8,1,-8,6,-12,12,-12,7,-6,-6,-5);rect(-8,-10,10,3,D);
  poly('#87dce3',8,-13,13,-17,16,-15,14,-12);rect(17,-7,4,2,W);ctx.restore();
}
function rocket(b,x,y,z,t) {
  const {ctx,poly,rect,ln,p}=b;ctx.save();ctx.translate(round(x),round(y));ctx.scale(z,z);
  fire(b,0,13,8+sin(t*8)*2,t);
  poly(D,-6,0,-6,-38,-4,-48,0,-55,4,-48,7,-38,7,0);
  poly('#dae3e0',-4,-2,-4,-38,0,-51,4,-37,5,-2);rect(2,-37,3,34,'#909ca8');
  rect(-4,-31,9,5,p.mid);rect(-4,-17,9,2,'#b44c43');rect(-4,-13,9,1,'#b44c43');
  for(const side of [-1,1]){ln(side*4,-12,side*13,2,D,2);ln(side*5,-5,side*12,2,p.glow);rect(side*13-3,2,7,2,K);}
  rect(-5,-2,11,4,K);ctx.restore();
}
function portal(b,x,y,r,t) {
  const {rim,oval,ln,p}=b;oval(x,y,r,r,D);
  for(let j=0;j<3;j++)rim(x,y,r-j*2,r-j*2,j===1?p.edge:p.accent);
  for(let j=0;j<10;j++) {
    const a=j*TAU/10+t*.45,k=a+TAU*.3;
    ln(x+cos(a)*r,y+sin(a)*r,x+cos(k)*r*.72,y+sin(k)*r*.72,p.edge);
    b.rect(x+cos(a)*r,y+sin(a)*r,2,2,p.glow);
  }
}
function blackHole(b,x,y,r,t) {
  const {rim,oval,ctx,p}=b;ctx.save();ctx.translate(round(x),round(y));ctx.rotate(-.22);
  rim(0,0,r*1.6,r*.42,p.accent,3);rim(0,0,r,r,p.edge,3);oval(0,0,r*.91,r*.96,'#0c0c1b');
  ctx.beginPath();ctx.ellipse(0,0,r*1.65,r*.4,0,0,Math.PI);ctx.strokeStyle=p.glow;ctx.lineWidth=2;ctx.stroke();
  for(let i=0;i<6;i++){const a=t+i; b.rect(cos(a)*r*1.5,sin(a)*r*.43,2,1,W);}
  ctx.restore();
}
function radar(b,x,y,r,t) {
  const {oval,rim,ln,poly,p}=b;oval(x,y,r+2,r+2,p.shade);oval(x,y,r,r,p.bg);
  for(let j=1;j<=3;j++)rim(x,y,r*j/3,r*j/3,p.edge);
  ln(x-r,y,x+r,y,p.mid);ln(x,y-r,x,y+r,p.mid);
  const a=t*1.4;poly(p.mid,x,y,x+cos(a-.48)*r,y+sin(a-.48)*r,x+cos(a)*r,y+sin(a)*r);
  ln(x,y,x+cos(a)*r,y+sin(a)*r,p.glow);
  for(let j=0;j<3;j++)b.rect(x+cos(j*2.4+1)*r*.71,y+sin(j+1)*r*.64,2,2,p.accent);
}
function shelf(b,x,y,w,h,seed) {
  const {rect,p}=b;rect(x-2,y-2,w+4,h+5,p.shade);rect(x,y,w,h,D);
  for(let row=0;row<3;row++){
    const yy=y+(row+1)*h/3-2; rect(x,yy,w,2,p.edge);
    for(let j=2;j<w-4;j+=5){
      const k=(seed+j+row*13)%7, ht=3+(k%6);
      rect(x+j,yy-ht,3,ht,[p.mid,p.accent,'#96655e',p.edge][k%4]);rect(x+j,yy-ht+2,2,1,k%2?p.mid:p.glow);
    }
  }
}
function monitor(b,x,y,w,h,t,seed) {
  const {rect,p}=b;rect(x-2,y-2,w+4,h+4,p.shade);rect(x,y,w,h,p.mid);rect(x+2,y+2,w-4,h-4,D);
  for(let j=0;j<(h-6)/4;j++){const len=3+mod(seed+j*17,w-9);rect(x+4,y+4+j*4,len,1,j%3?p.edge:p.accent);}
  rect(x+w-6,y+h-5,2,1,floor(t*3)%2?p.glow:p.mid);
}
function clouds(b,t,seed) {
  const {rect,p}=b;
  for(let j=0;j<5;j++){const x=mod(j*61+seed-t*2,270)-28,y=12+(j*13+seed)%28;
    rect(x,y,22+j,2,p.mist);rect(x+4,y-2,12,2,p.mist);rect(x+7,y-3,6,1,p.edge);}
}
function ridge(b,t,seed,y,speed,amp,col) {
  const pts=[-12,140,-12,y]; const step=14,shift=mod(t*speed,step),off=floor(t*speed/step);
  for(let i=-1;i<19;i++)pts.push(i*step-shift,y+sin((i+off)*1.13+seed)*amp+cos((i+off)*.49)*amp);
  pts.push(242,140);b.poly(col,...pts);
}
function sky(b,s,t,n) {
  const {rect,p,oval}=b;
  rect(0,0,224,136,p.bg); rect(0,37,224,24,p.far);rect(0,61,224,75,p.mid);
  const mx=27+n%161,my=23+n%19;
  oval(mx,my,15,15,p.far);oval(mx,my,11,11,p.edge);rect(mx-9,my+3,19,1,p.far);
  for(let i=0;i<34;i++){const x=(n%223+i*47+i*i*7)%223,y=(i*17+n%11)%56;
    rect(x,y,i%7===0?2:1,1,(i+floor(t*1.2))%7?p.edge:p.glow);}
  if(s.angle==='side_scroller'||s.angle==='low_angle')clouds(b,t,n%91);
}

function backdrop(b,s,t,n) {
  const {p,rect,poly,ln,oval,rim}=b,set=s.archetype, slide=s.angle==='side_scroller'?t*2:0;
  if(['dragon_lair','gollum_cave','dungeon_torch','blacksmith_forge'].includes(set)){
    rect(0,0,224,70,p.bg);
    for(let j=0;j<12;j++){
      const a=mod(j*23-slide,276)-23,h=10+mod(n+j*13,21);
      poly(p.far,a-5,0,a+24,0,a+19,8,a+12,h+8,a+7,h-2,a+4,11);
      poly(p.mid,a+7,3,a+15,2,a+12,h+6,a+9,h-2);
      if(j%3===1){ln(a+18,43,a+11,49,p.edge);ln(a+11,49,a+13,55,p.edge);ln(a+13,55,a+6,59,p.edge);}
    }
    if(set==='dragon_lair'||set==='blacksmith_forge'){
      for(let j=0;j<9;j++){const a=j*28;rect(a,59+sin(j)*4,18,2,p.edge);rect(a+7,61+sin(j)*4,6,1,p.accent);}
    }else{
      for(let j=0;j<13;j++){const a=n%13+j*17,v=mod(t*19+j*13,32);if(v<22)rect(a,18+v,1,2,p.edge);}
    }
  }else if(['library_candles','wizard_hall','chess_palace','boss_bridge'].includes(set)){
    rect(0,0,224,67,p.bg);
    for(let j=0;j<6;j++){
      const a=mod(j*50-slide,300)-25;
      poly(p.mid,a-14,55,a-14,26,a-10,18,a,9,a+10,18,a+14,26,a+14,55);
      poly(p.mist,a-10,53,a-10,28,a-8,21,a,14,a+8,21,a+10,28,a+10,53);
      ln(a,16,a,53,p.bg,2);ln(a-10,32,a+10,32,p.bg,2);
      if(j%2===0){poly(p.edge,a-8,24,a-1,17,a-1,31,a-8,31);rect(a+2,35,6,12,p.edge);}
      rect(a-16,55,32,2,p.edge);
    }
  }else if(['noir_detective','rain_stop','bike_lane','ramen_stall','cinema_set'].includes(set)){
    for(let j=0;j<15;j++){
      const a=mod(j*19-slide,285)-20,h=13+mod(j*j*5+n,29),v=66-h;
      rect(a,v,17,h,p.far);rect(a+3,v-3,6,4,p.far);
      for(let k=0;k<6;k++){const u=a+3+k%3*4,q=v+4+floor(k/3)*6;
        if((j*3+k+n)%4!==0)rect(u,q,2,2,(j+k)%4?p.mid:p.edge);}
      if(set==='bike_lane'&&j%3===0){rect(a+10,v-5,3,13,p.accent);rect(a+10,v-2,3,1,p.bg);}
    }
    if(set==='rain_stop'||set==='ramen_stall') {
      for(let j=0;j<3;j++){const a=j*110-10;ln(a,13,a+48,21,p.shade);ln(a+48,21,a+110,12,p.shade);rect(a,8,2,42,p.shade);}
    }
  }else if(set==='space_orbit'||set==='portal_summon'){
    for(let j=0;j<68;j++){const a=mod(j*47+n%60,224),v=mod(j*19+floor(j/7)*3,66);rect(a,v,1,1,j%8?p.mid:p.glow);}
    if(set==='space_orbit'){const a=31+n%46;oval(a,35,10,10,p.edge);rim(a,35,15,3,p.accent);rect(a-7,31,13,1,p.mid);}
  }else if(['cyber_terminal','matrix_rain','marine_bunker','submarine_sonar','chalk_lab'].includes(set)){
    rect(0,0,224,64,p.bg);
    for(let j=0;j<8;j++){
      const a=mod(j*35-slide,280)-32;
      rect(a,7,30,49,p.far);rect(a+2,10,26,2,p.mid);rect(a+3,47,22,1,p.mid);
      for(let k=0;k<3;k++)rect(a+4,18+k*4,14-k*3,1,p.mid);
      rect(a+23,15,2,2,(j+floor(t))%5?p.edge:p.glow);
    }
    if(set==='matrix_rain')columnsOfRain(b,0,0,224,57,t*.7,n%40);
    if(set==='submarine_sonar'){for(let j=0;j<3;j++){const a=25+j*87;rim(a,30,13,13,p.edge,2);oval(a,30,10,10,p.mid);rect(a-6,25,8,1,p.accent);}}
  }
}

// Set pieces are built around their ground contact point and can be restaged on
// either side of a shot. A and B are independent scenery, not mirrored scenery.
function scenery(b,set,x,y,z,t,n,side) {
  const {ctx,p,rect,poly,ln,rim,oval,stamp}=b;
  ctx.save();ctx.translate(round(x),round(y));ctx.scale(z,z);
  switch(set) {
    case 'dragon_lair':
    case 'gollum_cave': {
      const hot=set==='dragon_lair';
      for(let j=0;j<4;j++){
        let a=j*11-21,h=12+mod(n+j*13,28);
        poly(p.shade,a-8,1,a-4,-h+5,a,-h,a+6,-h+8,a+9,1);
        poly(j%2?p.mid:p.edge,a-4,-h+5,a,-h,a+3,-4,a-4,-1);
        ln(a,-h,a+2,-h+8,p.accent);
      }
      if(hot && side) {oval(0,-2,21,4,'#9c4643');fire(b,0,-3,12,t);}
      else if(hot){for(let j=0;j<5;j++)stamp('coin',-12+j*5,-2-(j%2)*2,.8);}
      else if(side){oval(0,-1,20,4,p.edge);rim(0,-1,10+sin(t)*4,2,p.accent);}
      else {stamp('bone',-4,0,1.3);stamp('shell',9,-3,.8);}
      break;
    }
    case 'wizard_hall':
    case 'boss_bridge': {
      const hall=set==='wizard_hall';
      pillar(b,-18,-46,7,46);pillar(b,12,-46,7,46);
      poly(p.edge,-20,-44,-14,-50,0,-58,17,-50,21,-44,15,-44,0,-52,-14,-44);
      if(hall){
        poly(side?'#873e4a':'#33576e',-7,-47,8,-47,8,-18,1,-23,-7,-18);
        ln(-5,-45,-5,-22,gold);stamp(side?'crown':'snitch',1,-28,.8);
        for(let i=0;i<2;i++)stamp('candle',-16+i*34,-15+sin(t*2+i)*2,.8);
      }else{
        rect(-23,-4,46,5,p.edge);ln(-23,-4,23,-4,p.glow);
        if(side)fire(b,5,-3,9,t);else stamp('staff',-3,-1,2.5);
      }break;
    }
    case 'marine_bunker': {
      poly(p.shade,-28,0,-28,-20,-19,-31,11,-31,27,-19,27,0);
      poly(p.edge,-24,-20,-16,-28,11,-28,20,-20);
      rect(-23,-18,46,15,p.mid);rect(-15,-19,30,6,D);rect(-13,-18,23,1,p.glow);
      for(let j=0;j<3;j++){rect(-21+j*15,-6,6,2,p.edge);rect(-20+j*15,-7,2,1,p.accent);}
      if(side){stamp('rifle',8,-19,1.45);rect(-1,-23,3,4,D);}else stamp('crate',-20,2,1.5);
      break;
    }
    case 'chess_palace':
      for(let j=0;j<4;j++)for(let i=0;i<5;i++)rect(-21+i*8,-6+j*2,8,2,(i+j)%2?p.edge:p.shade);
      stamp(side?'knight':'pawn',0,-3,side?3.4:3);stamp(side?'pawn':'knight',-15,1,1.4);
      rect(-20,-35,2,22,p.edge);poly(p.accent,-18,-35,-5,-35,-9,-31,-18,-31);break;
    case 'matrix_rain':
      rect(-24,-45,47,45,p.bg); columnsOfRain(b,-23,-44,45,41,t,n%47);
      if(side){poly(p.shade,-16,1,-12,-13,6,-15,15,1);stamp('plug',9,-5,1.5);}
      else {rect(-14,-2,30,2,p.edge);stamp('phone',0,-3,2);}break;
    case 'blacksmith_forge':
      if(side) {
        rect(-16,-32,32,33,p.shade);rect(-9,-49,13,18,p.mid);rect(-11,-51,17,4,p.edge);
        for(let i=0;i<3;i++)for(let j=0;j<3;j++)rect(-15+i*10+(j%2)*2,-28+j*9,8,6,p.mid);
        rect(-9,-16,19,16,D);fire(b,0,-1,10,t);
      }else{
        rect(-12,-4,24,6,'#694636');poly('#72808d',-23,-23,16,-23,15,-18,5,-15,3,-10,12,-6,-12,-6,-5,-12,-7,-16,-17,-17);
        ln(-22,-24,16,-24,W);stamp('hammer',2+sin(t*4)*4,-23-Math.abs(sin(t*4))*6,1.5);
      }break;
    case 'space_orbit':
      if(side)blackHole(b,0,-19,14,t);
      else {
        rect(-5,-25,10,16,p.glow);rect(-3,-22,6,10,p.mid);ln(-22,-19,22,-19,W);
        for(const a of [-23,8]){rect(a,-25,16,13,p.edge);for(let i=0;i<3;i++)for(let j=0;j<2;j++)rect(a+1+i*5,-24+j*6,4,4,p.mid);}
        stamp('dish',2,-25,1.1);ln(0,-9,0,-4,p.accent);
      }break;
    case 'noir_detective':
      if(side) {
        rect(-19,-43,38,39,'#815d4a');rect(-17,-41,34,35,'#a07b59');
        for(let j=0;j<5;j++){const a=-12+mod(n+j*11,22),v=-37+j*5;rect(a,v,6,7,W);rect(a+1,v+1,4,2,p.mid);if(j)ln(a+3,v+1,-7,-32,'#b9504b');rect(a+2,v,2,1,'#ad3f40');}
        ln(-15,-4,-18,1,p.mid);ln(15,-4,17,1,p.mid);
      }else {
        rect(-3,-36,3,37,D);poly(p.shade,-11,-29,-5,-39,1,-39,8,-29);rect(-8,-29,15,2,p.glow);
        poly(p.mist,-7,-27,7,-27,17,-5,-18,-5);rect(-19,-6,40,4,'#705444');
        stamp('phone',-8,-6,1.15);stamp('receipt',8,-6,1);
      }break;
    case 'zen_garden': {
      for(let j=0;j<4;j++)rim(0,-1,12+j*5,2+j*2,p.edge);
      if(side){poly('#5e4840',-5,0,1,-22,-4,-34,2,-35,6,-22,13,-29,15,-26,7,-15,5,0);
        for(const [a,c,r] of [[-7,-32,13],[8,-38,13],[15,-27,9]]){oval(a,c,r,5,p.mid);rect(a-r+3,c-3,r,2,p.accent);}}
      else{oval(-5,-4,11,7,p.shade);oval(-7,-6,7,4,p.edge);oval(10,-2,6,4,p.mid);stamp('rake',16,-1,1.4);}
      break;
    }
    case 'portal_summon':
      if(side)portal(b,0,-21,18,t);
      else {block(b,0,-5,16,7,5);stamp('prism',0,-11+sin(t*2)*2,2.6);rim(0,-12,13,3,p.accent);}
      break;
    case 'cyber_terminal':
      if(side){rect(-17,-38,34,38,p.shade);for(let j=0;j<5;j++){rect(-14,-35+j*7,28,5,p.mid);
        rect(-12,-34+j*7,15,1,p.edge);rect(9,-34+j*7,2,2,(j+floor(t*2))%3?p.glow:p.accent);}}
      else {monitor(b,-21,-33,42,26,t,n);rect(-3,-6,6,4,p.edge);poly(p.shade,-22,1,-17,-4,16,-4,22,1);for(let j=0;j<5;j++)rect(-13+j*6,-2,3,1,p.accent);}
      break;
    case 'library_candles':
      shelf(b,-23,-40,46,39,n);
      for(let j=0;j<3;j++)stamp('candle',-17+j*16,-17-(j%2)*16+sin(t+j)*3,1);
      if(!side){ln(8,2,0,-28,p.accent,2);ln(14,2,6,-28,p.accent,2);for(let j=0;j<5;j++)ln(7-j,-3-j*5,12-j,-3-j*5,p.glow);}break;
    case 'dungeon_torch':
      if(side){pillar(b,-15,-36,8,37);pillar(b,9,-36,8,37);poly(p.mid,-17,-36,-11,-44,0,-48,12,-44,18,-36,10,-33,0,-40,-9,-34);
        for(let j=0;j<5;j++)rect(-7+j*4,-34,2,24+(j%2)*5,D);stamp('torch',-14,-12,1.6);}
      else{oval(0,0,19,5,p.shade);ln(-11,0,10,-4,'#98694b',4);ln(9,1,-8,-6,'#785647',4);fire(b,0,-3,14,t);stamp('key',15,2,.9);}break;
    case 'rocket_pad':
      if(side){rocket(b,0,-2-Math.abs(sin(t*.7))*5,.9,t);}
      else {for(const a of [-9,9])rect(a,-49,3,50,p.edge);
        for(let j=0;j<5;j++){ln(-8,-j*10,10,-(j+1)*10,p.accent);ln(10,-j*10,-8,-(j+1)*10,p.mid);rect(-9,-j*10,21,2,p.edge);}
        rect(-12,-51,37,4,p.mid);rect(20,-48,2,10,p.accent);rect(-10,-53,3,2,floor(t*3)%2?'#fd7265':p.mid);}
      break;
    case 'cinema_set':
      if(side){ln(-17,-2,-10,-19,D,4);ln(-10,-19,15,-41,p.edge,4);ln(-14,-18,13,-44,p.accent);
        rect(-21,-16,9,6,p.mid);ln(14,-43,14,-34,p.glow);stamp('camera',15,-27,1.3);oval(-16,0,6,3,D);}
      else{ln(-2,-16,-13,1,p.edge,2);ln(-2,-16,11,1,p.edge,2);ln(-2,-16,-2,1,p.accent);
        stamp('camera',-2,-16,2.1);stamp('reel',-7,-28,1.2);stamp('reel',4,-28,1.2);}
      break;
    case 'submarine_sonar':
      if(side){oval(0,-18,23,14,p.shade);oval(0,-18,19,10,p.edge);oval(0,-18,16,8,p.mid);
        stamp('fish',sin(t)*5,-15,1.3);for(let j=0;j<4;j++)rect(-14+j*8,-29,2,2,W);}
      else {rect(-18,-32,36,34,p.shade);radar(b,0,-18,12,t);rect(-13,-3,25,2,p.edge);}break;
    case 'rain_stop':
      if(side){rect(-21,-34,3,35,p.edge);rect(16,-34,3,35,p.edge);poly(p.shade,-27,-33,-19,-40,20,-40,26,-33);
        rect(-25,-34,50,2,p.accent);rect(-14,-12,29,4,'#a77456');rect(-13,-7,28,3,'#bc936b');rect(-11,-4,2,5,D);rect(10,-4,2,5,D);}
      else{rect(-1,-41,3,42,p.shade);oval(0,-39,7,7,p.accent);rect(-4,-41,8,3,p.mid);
        rect(-8,-29,16,16,p.edge);rect(-6,-27,12,12,W);for(let j=0;j<4;j++)rect(-4,-25+j*2,8-j,1,p.mid);}
      break;
    case 'ramen_stall':
      if(side){rect(-20,-37,3,38,p.mid);rect(18,-37,3,38,p.mid);poly(p.shade,-26,-37,-16,-44,15,-44,26,-37);
        for(let j=0;j<5;j++){rect(-23+j*10,-36,9,11+(j%2)*2,'#aa4c48');rect(-21+j*10,-33,4,1,'#ffd5a4');}
        rect(-21,-9,44,4,'#b4825c');rect(-18,-5,38,6,p.mid);stamp('bowl',1,-9,1.2);}
      else{ln(-19,-34,18,-39,p.edge);for(let j=0;j<3;j++){let a=-13+j*13,v=-28-j*2+sin(t+j);
        oval(a,v,5,8,'#bd574e');rect(a-3,v-5,2,10,gold);rect(a-3,v-8,6,2,D);rect(a-3,v+6,6,2,D);}stamp('pot',2,0,1.8);}
      break;
    case 'chalk_lab': {
      const v=round(sin(t)*2);rect(-24,-38+v,48,30,'#986e50');rect(-22,-36+v,44,26,'#23453e');
      for(let j=0;j<3;j++){let a=-18+j*12;ln(a,-16+v,a+5,-28+v,p.glow);ln(a+5,-28+v,a+11,-19+v,p.glow);rect(a,-13+v,6,1,p.accent);}
      if(side)stamp('abacus',0,0,1.8);else {rect(-11,-9,3,10,p.mid);rect(11,-9,3,10,p.mid);}
      break;
    }
    case 'bike_lane':
      if(side){rect(-2,-34,4,36,D);stamp('light',0,-24,2.1);rect(-20,-15,2,16,p.mid);stamp('sign',-19,-10,1.4);}
      else {bike(b,0,-4,1,t);ln(-26,-1,-8,-1,p.accent);}break;
  }
  ctx.restore();
}

function feature(b,s,x,y,z,t) {
  const {p,stamp,rect,ln,rim,ctx}=b,[id,act]=s.prop.split('.');
  const a=t*2.7,beat=sin(a),sway=sin(t*1.8),lift=Math.abs(beat);
  switch(act){
    case 'orbit':x+=cos(t*1.4)*8*z;y+=sin(t*1.4)*4*z;break;
    case 'drift':x+=sway*5*z;y+=sin(a)*2*z;break;
    case 'jump':y-=lift*5*z;break;
    case 'sweep':x+=beat*5*z;break;
    case 'snap':y-=Math.max(0,beat)**6*3*z;break;
    case 'steam':for(let j=0;j<3;j++){const v=mod(t*8+j*4,12);ln(x+j*2+sin(v),y-6*z-v,x+j*2+sin(v+1)*2,y-9*z-v,p.glow);}break;
    case 'pulse':if(beat>.45)rim(x,y-4*z,6*z+lift*3,3*z+lift*2,p.edge);break;
  }
  ctx.save();ctx.translate(round(x),round(y));
  if(act==='swing'||act==='bend'||act==='sweep')ctx.rotate(beat*(act==='swing'?.32:.14));
  if(act==='spin')ctx.scale(.45+.55*Math.abs(cos(a)),1);
  stamp(id,0,0,z);
  if(id==='ring'||id==='snitch'||id==='medal')sparkle(b,2*z,-5*z,p.glow,1+floor(lift*2));
  if(id==='bento'){rect(-2*z,-4*z,z,z,D);rect(z,-4*z,z,z,D);rect(0,-2*z,z,z,'#e98a81');}
  if(id==='chest'&&beat>.15){rect(-3*z,-6*z,6*z,2*z,gold);sparkle(b,0,-9*z,p.glow,2);}
  ctx.restore();
}
function actor(b,s,x,y,z,t,n) {
  const {stamp,ln,poly,rect,p,ctx}=b,id=heroOf[s.archetype];
  const bob=round(sin(t*3+n%11)*.8*z), foot=y+bob;
  // Side shots animate the broom, the motorcycle and the marine's recoil independently.
  if(s.archetype==='bike_lane'){bike(b,x,y,z*1.12,t);stamp('actor/'+id,x-2*z,foot-5*z,z*.98);}
  else stamp('actor/'+id,x,foot,z);
  const pos=patterns.get('actor/'+id),hx=x+(id==='dragon'?9:pos.w*.41)*z,hy=foot-pos.h*.29*z;
  switch(id){
    case 'gollum':stamp('ring',x+5*z,foot-5*z,z*1.25);sparkle(b,x+6*z,foot-11*z,p.glow,1+floor(Math.abs(sin(t*2))*2));break;
    case 'harry':
      if(s.prop.startsWith('broom')||s.prop.startsWith('snitch')) {
        ln(x-15*z,foot-2*z,x+17*z,foot-7*z,'#c9935e',2*z);
        for(let i=0;i<5;i++)ln(x-10*z,foot-3*z,x-(19+i%3)*z,foot+(-4+i)*z,'#dfb866');
        stamp('snitch',x+14*z,foot-18*z+sin(t*3)*2,z);
      }
      ln(hx-2*z,hy,hx+4*z,hy-5*z,'#d4a66a',z);sparkle(b,hx+4*z,hy-5*z,p.glow,1);break;
    case 'marine':{
      const burst=floor(t*9)%7<2, m=hx+(burst?7:8)*z;
      stamp('rifle',hx-1*z,hy+1*z,z*1.45);
      if(burst){poly(gold,m,hy-3*z,m+8*z,hy-5*z,m+4*z,hy-2*z,m+10*z,hy,m,hy);
        rect(m+12*z,hy-2*z,9*z,z,W);}
      break;
    }
    case 'gandalf':
      ln(x-9*z,foot,x-8*z,foot-22*z,'#b38964',2*z);stamp('prism',x-8*z,foot-20*z,z*.9);
      sparkle(b,x-8*z,foot-23*z,p.glow,2);break;
    case 'dragon':{
      const mouthX=x+11*z,mouthY=foot-7*z,ex=(8+Math.max(0,sin(t*3))*6)*z;
      if(s.phase==='debug_combat'||sin(t*2)>.3){
        poly('#e96a47',mouthX,mouthY,mouthX+ex*.6,mouthY-3*z,mouthX+ex*.5,mouthY-6*z,mouthX+ex*1.6,mouthY-3*z,mouthX+ex,mouthY-z,mouthX+ex*1.5,mouthY+2*z,mouthX+ex*.5,mouthY+2*z);
        ln(mouthX,mouthY,mouthX+ex,mouthY-z,W,z);}
      break;
    }
    case 'neo':
      for(let j=0;j<3;j++){const u=mod(t*15+j*17,43);stamp('bullet',x-30*z+u*z,foot-(6+j*4)*z,z*.57); }break;
    case 'holmes':stamp('lens',hx,hy,z);break;
    case 'strange':b.rim(hx,hy-2*z,4*z,4*z,p.glow);break;
    case 'spirit':ln(x+6*z,hy,x+6*z,foot-22*z,p.glow,z);stamp('umbrella',x+6*z,foot-16*z,z*1.8);break;
    case 'einstein':stamp('chalk',hx,hy,z*.8);break;
    case 'dwarf':stamp('hammer',hx,hy-Math.abs(sin(t*4))*3*z,z*1.4);break;
  }
  ctx.save();
  if(s.angle!=='letterbox_cutin')feature(b,s,x-(id==='dragon'?13:9)*z,foot-4*z,z*1.15,t);
  ctx.restore();
}
function atmosphere(b,s,t,n) {
  const {p,rect,ln}=b, rain=s.archetype==='rain_stop'||s.archetype==='bike_lane';
  for(let i=0;i<14;i++){
    const x=mod(n%224+i*39+t*(rain?-17:2+i%4),230)-3;
    const y=mod(i*29+n%17+t*(rain?64:-6),100)+5;
    if(rain)ln(x,y,x-2,y+5,i%3?p.edge:p.accent);
    else if(i%5===0)sparkle(b,x,y,p.accent,1);
    else rect(x,y,1,1,i%3?p.edge:p.glow);
  }
}
function iso(b,s,t,n) {
  const {p,poly,ln,oval}=b;
  ridge(b,0,n%33,52,0,9,p.far);
  poly(p.shade,-18,72,94,28,241,78,241,92,130,137,-18,86);
  poly(p.mid,-18,72,94,28,241,78,130,130);
  // Both axes use the same oblique basis as the two raised plinths.
  b.ctx.save();b.ctx.beginPath();b.ctx.moveTo(-18,72);b.ctx.lineTo(94,28);b.ctx.lineTo(241,78);b.ctx.lineTo(130,130);b.ctx.closePath();b.ctx.clip();
  for(let j=-9;j<18;j++){ln(-44,j*10,259,j*10+105,p.edge);ln(-44,j*10,259,j*10-125,p.edge);}
  b.ctx.restore();
  block(b,48,76,28,7,10);scenery(b,s.archetype,48,66,.76,t,n,0);
  block(b,173,74,33,8,11);scenery(b,s.archetype,172,63,.8,t,n,1);
  block(b,111,105,32,7,11);oval(110,94,15,3,p.shade);
  actor(b,s,111,88+sin(t*2)*2,1.92,t,n);
  for(let i=0;i<4;i++)b.rect(86+i*7,92-i*2,2,1,p.glow);
}
function sideShot(b,s,t,n) {
  const {p,rect,poly}=b;
  ridge(b,t,n%17,48,2,9,p.far);ridge(b,t,n%23,60,5,8,p.mid);ridge(b,t,n%29,76,9,6,p.edge);
  for(let j=0;j<2;j++){const a=mod(j*153+37-t*7,306)-30;
    scenery(b,s.archetype,a,83,.79,t,n,j);}
  rect(0,94,224,42,p.shade);rect(0,93,224,3,p.accent);rect(0,96,224,3,p.edge);
  for(let j=0;j<12;j++){const a=mod(j*24-t*23,288)-18;poly(p.mid,a,99,a+14,99,a+8,104,a-2,104);rect(a-2,110+(j%2)*4,8,2,p.mid);}
  const x=102+sin(t*.7)*11, flying=s.archetype==='wizard_hall'||s.archetype==='space_orbit';
  b.oval(x,93,17,3,D);actor(b,s,x,(flying?84:93)-Math.abs(sin(t*3))*(flying?6:2),2,t,n);
}
function pov(b,s,t,n) {
  const {p,poly,ln,rect,stamp,oval}=b, vx=103+round(sin(t*.6)*4),vy=54;
  poly(p.shade,0,0,224,0,vx+12,vy-8,vx-12,vy-8);
  poly(p.mid,0,0,vx-12,vy-8,vx-12,vy+8,0,112);
  poly(p.far,224,0,224,112,vx+12,vy+8,vx+12,vy-8);
  poly(p.edge,0,111,vx-12,vy+8,vx+12,vy+8,224,111,224,136,0,136);
  for(const [u,v] of [[0,0],[224,0],[0,110],[224,110],[27,136],[187,136]])ln(vx,vy,u,v,p.edge);
  for(let j=1;j<6;j++) {
    const d=mod(j/5+t*.08,1)**2,a=11+115*d,c=7+55*d;
    ln(vx-a,vy-c,vx-a,vy+c,p.edge,1+d);ln(vx+a,vy-c,vx+a,vy+c,p.edge,1+d);
    ln(vx-a,vy+c,vx+a,vy+c,p.mid); rect(vx-a+1,vy-c,4+d*6,1+d,p.glow);
  }
  scenery(b,s.archetype,38,79,.76,t,n,0);scenery(b,s.archetype,185,75,.76,t,n,1);
  oval(vx,76,12,2,p.shade);actor(b,s,vx,76,1.2,t,n);
  // Stepped silhouettes for sleeves, knuckles, thumb, then the equipped item.
  const dy=round(sin(t*2.8)*2);
  poly(D,0,136,0,112,16,99+dy,31,93+dy,44,98+dy,51,106+dy,37,121,34,136);
  poly(p.mid,0,136,0,116,18,103+dy,34,112+dy,24,136);
  poly('#ce9478',17,103+dy,26,96+dy,36,95+dy,45,99+dy,47,106+dy,35,112+dy,26,109+dy);
  rect(26,97+dy,9,3,'#ffce9e');rect(19,104+dy,8,2,'#f1b18b');
  poly(D,145,136,160,109+dy,169,93+dy,178,85+dy,191,87+dy,202,101+dy,224,115,224,136);
  poly(p.mid,157,136,172,106+dy,187,98+dy,224,117,224,136);
  poly('#e3ab88',165,103+dy,170,94+dy,178,89+dy,187,90+dy,194,99+dy,183,108+dy,173,111+dy);
  const tool={marine_bunker:'rifle',wizard_hall:'wand',dungeon_torch:'torch',noir_detective:'lens',boss_bridge:'staff'}[s.archetype];
  if(tool==='rifle'){
    poly(D,168,111,139,84,125,68,126,61,130,61,155,81,182,92,191,107);
    poly(p.edge,169,104,137,77,131,66,136,68,156,83,181,95);rect(126,61,5,4,p.glow);
    if(floor(t*9)%6<2){sparkle(b,125,61,gold,5);ln(123,60,vx+7,vy+3,W);}
  }else if(tool){stamp(tool,174,98+dy,2.8);if(tool==='torch')fire(b,173,86+dy,5,t);}
  else feature(b,s,175,99+dy,2.5,t);
  for(let i=0;i<4;i++){const a=i%2?213:10,c=i<2?15:94;ln(a,c,a+(i%2?-8:8),c,p.accent);ln(a,c,a,c+(i<2?5:-5),p.accent);}
  ln(vx-6,vy,vx-3,vy,p.glow);ln(vx+3,vy,vx+6,vy,p.glow);
}
function low(b,s,t,n) {
  const {p,ln,poly,rect,oval}=b, vx=103+n%24;
  for(let j=-4;j<=4;j++){const a=vx+j*57;poly(j%2?p.far:p.bg,vx,4,a,136,a+25,136);}
  // Buildings spread toward the camera beneath narrow, converging roof lines.
  poly(p.shade,-8,136,-8,3,28,31,61,136);poly(p.mid,0,136,0,14,23,35,45,136);
  poly(p.shade,232,136,232,4,197,28,163,136);poly(p.mid,224,136,224,13,201,34,183,136);
  for(let j=0;j<6;j++){ln(0,28+j*15,25+j*3,45+j*13,p.edge);ln(224,29+j*16,201-j*3,39+j*14,p.edge);}
  scenery(b,s.archetype,37,106,1,t,n,0);
  if(s.id==='spacex-landing'){scenery(b,'rocket_pad',197,105,.64,t,n,0);rect(68,93,85,4,p.edge);rect(75,93,72,1,p.glow);}
  else if(s.id==='chibi-lunch'){for(let j=0;j<4;j++)oval(171+j*9,37+j*12,2+j%2,1+j%2,p.edge);}
  else scenery(b,s.archetype,189,102,.96,t,n,1);
  if(s.id==='spacex-landing'){rocket(b,111,88+sin(t*.8)*6,1.45,t);b.stamp('actor/astronaut',80,98,1);}
  else if(s.id==='chibi-lunch'){
    blackHole(b,112,45,29,t);feature(b,s,116,77,3,t);b.stamp('actor/astronaut',67,98,1.1);
  }else{actor(b,s,109,110,3.85,t,n);}
  poly(p.shade,0,112,63,106,91,114,164,103,224,112,224,136,0,136);
  for(let j=0;j<7;j++)rect(12+j*34,112+(j%3)*3,4+j%3,1,p.edge);
}
// Top-down map plates never reuse the standing character or the horizon.
function overhead(b,s,t,n) {
  const {p,rect,poly,ln,oval,rim,stamp}=b, set=s.archetype,x=110,y=65;
  rect(0,0,224,136,p.bg);
  for(let j=0;j<9;j++)for(let i=0;i<15;i++)if((i*13+j*7+n)%4===0)rect(i*16,j*16,15,15,p.far);
  if(set==='chess_palace'){
    for(let j=0;j<8;j++)for(let i=0;i<12;i++)rect(24+i*15,5+j*15,15,15,(i+j)%2?p.mid:p.edge);
    for(let j=0;j<8;j++){oval(46+j*16,26,5,5,D);oval(46+j*16,25,3,3,p.glow);oval(46+j*16,98,5,5,D);oval(46+j*16,97,3,3,p.accent);}
    ln(81,70,81,40,p.glow,2);ln(81,40,96,40,p.glow,2);
  }else if(set==='submarine_sonar'){
    radar(b,x,y,50,t);radar(b,26,34,14,t*.7);
    for(let j=0;j<8;j++){rect(180,31+j*7,23-j%4*4,2,j%2?p.edge:p.accent);rect(23,68+j*4,16+j%3*3,1,p.mid);}
  }else if(set==='bike_lane'||set==='rocket_pad'){
    rect(0,28,224,78,p.mid);
    for(const v of [32,102])rect(0,v,224,2,p.accent);
    for(let j=0;j<10;j++){const lx=mod(j*32-t*26,256)-14;if(set!=='rocket_pad'||Math.abs(lx+7-109)>34)rect(lx,68,14,2,p.glow);}
    if(set==='rocket_pad'){rim(109,65,29,29,p.glow,2);rect(98,52,4,25,'rgba(226,232,240,0.34)');rect(118,52,4,25,'rgba(226,232,240,0.34)');rect(100,63,20,3,'rgba(226,232,240,0.34)');}
    else {for(const [a,v] of [[32,50],[145,84],[192,50]]){rect(a,v,15,6,p.accent);rect(a+8,v+1,4,4,p.shade);rect(a+14,v,2,2,gold);}}
  }else if(set==='space_orbit'||set==='portal_summon'||set==='matrix_rain'){
    if(set==='matrix_rain')columnsOfRain(b,0,0,224,120,t,n%25);
    for(let j=0;j<4;j++)rim(x,y,22+j*22,19+j*12,p.edge);
    if(set==='space_orbit')blackHole(b,x,y,15,t);
    else portal(b,x,y,17,t);
    for(let j=0;j<5;j++){const a=t*.43+j*1.27;oval(x+cos(a)*72,y+sin(a)*41,3,3,j%2?p.accent:p.glow);}
  }else if(set==='zen_garden'||set==='gollum_cave'||set==='dragon_lair'){
    for(let j=0;j<6;j++){rim(46,53,12+j*8,9+j*5,p.edge);rim(171,82,8+j*7,6+j*4,p.mid);}
    oval(44,53,12,7,p.mid);oval(42,51,6,3,p.accent);oval(169,80,10,5,p.edge);
    for(let j=0;j<5;j++){oval(79+j*13,85-j*6,5,3,p.mist);rect(77+j*13,83-j*6,4,1,p.accent);}
    if(s.prop.startsWith('fish')){stamp('fish',157+sin(t)*6,78,1.5);stamp('fish',151-sin(t)*7,69,1);}
  }else if(set==='wizard_hall'||set==='library_candles'||set==='cinema_set'||set==='chalk_lab'){
    for(let i=0;i<4;i++){const a=i<2?24+i*28:158+(i-2)*28;rect(a,19,19,79,p.shade);rect(a+2,20,15,76,p.mid);
      for(let j=0;j<7;j++){rect(a+3,23+j*10,13,2,j%2?p.edge:p.accent);rect(a+1,28+j*10,3,3,p.glow);}}
    if(set==='cinema_set'){ln(45,93,116,33,p.accent,4);stamp('camera',117,37,2);}
    if(set==='chalk_lab'){for(let j=0;j<3;j++)rim(x,y,14+j*4,25-j*5,p.accent);}
  }else{
    // Floor plans: dining counters, train platforms or the narrow bridge deck.
    const bridge=set==='boss_bridge'||set==='dungeon_torch';
    if(bridge){rect(0,42,224,45,p.mid);for(let j=0;j<19;j++){rect(j*13,43,1,43,p.shade);rect(j*13,41,4,3,p.accent);rect(j*13,85,4,3,p.accent);}}
    else for(const v of [26,85])for(let j=0;j<5;j++){
      const a=22+j*39;rect(a,v,24,13,p.shade);rect(a+1,v+1,22,10,p.mid);stamp(set==='ramen_stall'?'bowl':set==='blacksmith_forge'?'hammer':'disk',a+12,v+10,.9);}
  }
  // A crown of hair/helmet, two shoulders and moving boots seen straight down (with grounded contact shadow!).
  const a=t*.66+n%5,hx=x+cos(a)*12,hy=y+sin(a)*7,hat=set==='wizard_hall'||set==='boss_bridge';
  b.ctx.save();b.ctx.translate(round(hx),round(hy));b.ctx.rotate(round((a+1.57)*8)/8);
  oval(0,4,7,3,'rgba(0,0,0,0.35)');
  rect(-6,4,4,5+round(sin(t*5)),D);rect(2,4,4,5-round(sin(t*5)),D);
  oval(0,0,9,6,p.shade);rect(-9,-2,4,5,p.accent);rect(5,-2,4,5,p.accent);
  oval(0,-2,hat?7:5,hat?6:5,hat?'#aa7b53':p.edge);rect(-3,-5,5,2,hat?gold:p.accent);
  rect(-2,-7,4,1,p.glow);b.ctx.restore();
  feature(b,s,hx+15,hy-3,1.7,t);
}
function cutin(b,s,t,n) {
  const {p,poly,ln,rect,ctx}=b;
  scenery(b,s.archetype,178,91,1.45,t,n,1);
  poly(p.mid,-17,11,128,11,82,115,-17,115);poly(p.edge,115,11,127,11,78,115,66,115);
  for(let j=0;j<23;j++){
    const a=mod(j*13+t*(21+j%4),280)-24,v=15+(j*19)%84, k=8+(j*11)%31;
    ln(a,v,a+k,v-3-k*.24,j%4?p.mist:p.accent,j%6===0?2:1);
  }
  const id=heroOf[s.archetype],pat=patterns.get('actor/'+id),z=id==='dragon'?2.0:2.2;
  // Crisp well-proportioned close-up (zero giant pixel blobs, ring cleanly beside hero instead of covering face!)
  ctx.save();ctx.beginPath();ctx.rect(0,0,152,136);ctx.clip();
  actor(b,s,id==='dragon'?58:62,40+pat.h*z,z,t,n);ctx.restore();
  feature(b,s,168,78,2.1,t);
}
const shots={isometric:iso,side_scroller:sideShot,first_person:pov,low_angle:low,birds_eye:overhead,letterbox_cutin:cutin};
const artInfo=new WeakMap(), stages=new WeakMap(), hudLayouts=new WeakMap();
function sceneInfo(s) {
  let v=artInfo.get(s);if(!v){v={n:hash(s.id),p:lighting(s)};artInfo.set(s,v);}return v;
}
const font=(size,weight=700)=>weight+' '+size+'px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
function fitLines(ctx,str,max) {
  const lines=[];let line='';
  for(const ch of str){if(line&&ctx.measureText(line+ch).width>max){lines.push(line.trimEnd());line='';}
    if(ch!==' '||line)line+=ch;}
  if(line)lines.push(line);return lines;
}
function badge(ctx,w,h,s,p,opts=null) {
  // Lay out in actual destination pixels. Measuring only on resize/scene switch
  // avoids a font-measurement loop in the animation, especially in multi-agent PiP.
  let layout=hudLayouts.get(ctx);
  if(!layout||layout.w!==w||layout.h!==h||layout.s!==s){
    const tiny=w<200, fs=tiny?Math.max(7,Math.min(9,round(w/18))):Math.max(8,Math.min(11,round(w/44)));
    const row=fs+3,pad=tiny?3:5,margin=tiny?3:6,meta=PHASE_META[s.phase],shot=CAMERA_ANGLES[s.angle];
    const tag=tiny?shot.short:shot.short+' '+shot.label, title=meta.icon+' '+s.title, f=font(fs);
    ctx.font=f;const tagW=Math.ceil(ctx.measureText(tag).width)+pad*2;
    const lines=fitLines(ctx,title,Math.max(16,w-margin*2-tagW-pad*3));
    const tw=Math.ceil(Math.max(...lines.map(v=>ctx.measureText(v).width),0));
    const quoteSize=tiny?fs:Math.max(8,Math.min(10,fs)), fq=font(quoteSize,600);ctx.font=fq;
    const quoteLines=fitLines(ctx,s.quip,Math.max(32,w*(tiny?.72:.44)-pad*2));
    const qw=Math.ceil(Math.max(...quoteLines.map(v=>ctx.measureText(v).width),0))+pad*2+4;
    layout={w,h,s,f,fq,row,fs,quoteSize,pad,margin,tagW,lines,tw,tag,quoteLines,qw};hudLayouts.set(ctx,layout);
  }
  const {f,fq,row,fs,quoteSize,pad,margin,tagW,lines,tw,tag,quoteLines,qw}=layout;
  const tiny=w<200; // must live outside the cache branch (used below on every frame)
  const ellip = (txt, maxW) => {
    if (ctx.measureText(txt).width <= maxW) return txt;
    let lo = 0, hi = txt.length;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (ctx.measureText(txt.slice(0, m) + '…').width <= maxW) lo = m;
      else hi = m - 1;
    }
    return lo > 0 ? txt.slice(0, lo).trimEnd() + '…' : '…';
  };
  ctx.textBaseline='top';ctx.textAlign='left';
  if (!opts?.hideTitleBar) {
    const barH=row*lines.length+pad+2, y=h-margin-barH;
    const barW=Math.min(w-margin*2-(tiny?0:136), tagW+tw+pad*3+6);
    ctx.font=f;
    drawHudPlaque(ctx, margin-2, y-2, barW+4, barH+4, { corner: tiny ? 4 : 6 });
    ctx.fillStyle='rgba(212,168,83,0.22)';ctx.fillRect(margin+2,y+2,tagW-2,barH-4);
    ctx.fillStyle='#fde68a';ctx.fillText(tag,margin+pad,y+round((barH-fs)/2)-1);
    ctx.fillStyle=W;lines.forEach((v,i)=>ctx.fillText(ellip(v,Math.max(16,barW-tagW-pad*2)),margin+tagW+pad,y+pad/2+1+i*row));
  }
  // Compact dialogue bubble cleanly pinned to upper-right (NEVER duplicates title or overlaps bottom artwork!)
  if (!opts?.hideQuote) {
    const maxRightW = Math.max(40, w - (tiny ? margin * 2 : 254));
    const safeQw=Math.min(maxRightW, qw);
    const qh=quoteLines.length*(quoteSize+2)+pad*2, qx=Math.max(w - margin - safeQw, tiny ? margin : 248);
    const qy=margin;
    drawHudPlaque(ctx, qx-2, qy-2, safeQw+4, qh+4, { corner: tiny ? 4 : 6 });
    ctx.fillStyle='#fef3c7';ctx.font=fq;
    quoteLines.forEach((v,i)=>ctx.fillText(ellip(v,Math.max(16,safeQw-pad*2-2)),qx+pad,qy+pad-1+i*(quoteSize+2)));
  }
}
/**
 * Render into the caller's current coordinate system. Time is elapsed seconds,
 * matching the office animation clock. Optional agent colors tint the tally
 * light; all essential art is drawn locally, even before assets have loaded.
 */

// Crash guard: one broken scene must never kill the office tick / PiP / popup rAF loops.
export function renderMicroSceneStage(ctx,w,h,time,scene,agent=null,assets=null,opts=null) {
  guardedRender(ctx, 'micro:' + (scene?.id || scene?.title || '?'), w, h, () => _renderMicroSceneStageImpl(ctx,w,h,time,scene,agent,assets,opts));
}

function _renderMicroSceneStageImpl(ctx,w,h,time,scene,agent=null,assets=null,opts=null) {
  if(!ctx||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return;
  const s=(scene&&Object.hasOwn(shots,scene.angle)&&Object.hasOwn(heroOf,scene.archetype)&&
    Object.hasOwn(PHASE_META,scene.phase)&&Array.isArray(scene.palette)&&typeof scene.prop==='string')?scene:collection[0];
  const {p,n}=sceneInfo(s), t=Number.isFinite(time)?mod(time,86400):0;
  let stage=stages.get(ctx);
  if(stage===undefined){const canvas=canvasFor(ctx,224,136);stage=canvas?.getContext('2d')||null;stages.set(ctx,stage);}
  ctx.save();
  try {
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();ctx.imageSmoothingEnabled=false;
    const g=stage||ctx;g.save();
    try {
      if(!stage)g.scale(w/224,h/136);
      g.imageSmoothingEnabled=false;g.lineCap='butt';g.lineJoin='miter';
      const b=brush(g,p);
      if(s.angle!=='birds_eye'){sky(b,s,t,n);backdrop(b,s,t,n);}
      shots[s.angle](b,s,t,n);
      if(s.angle!=='birds_eye'&&s.angle!=='letterbox_cutin')atmosphere(b,s,t,n);
      const col=agent?.theme?.primary||agent?.color||p.accent;
      b.rect(5,5,3,2,typeof col==='string'?col:p.accent);b.rect(10,5,7,1,p.edge);
    } finally {g.restore();}
    if(stage)ctx.drawImage(stage.canvas,0,0,w,h);
    if(!opts?.hideBadge)badge(ctx,w,h,s,p,opts);
  } finally {ctx.restore();}
}
