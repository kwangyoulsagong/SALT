#!/bin/zsh
# SALT 로컬 전체 기동 · 상태 · 중지 — 명령 하나로(`OPS-002`). 배포 환경이 없어서 이 맥이 서버다(`OPS-001` 전까지).
#
#   ops/salt.sh up              전부 켠다(상시 프로세스는 launchd 에 등록 — 재부팅해도 다시 뜬다) + 웹 dev
#   ops/salt.sh up --replace    포트를 잡고 있는 수동 SALT 프로세스(예: `npm run dev` 로 띄운 BFF)를 내리고 launchd 로 바꾼다
#   ops/salt.sh status          무엇이 떠 있고 무엇이 빠졌나 · 헬스 · 마지막 뉴스 · 시세 갱신 시각
#   ops/salt.sh down [이름]      내린다(이름 없으면 전부 — 상시 서버 포함)
#   ops/salt.sh restart <이름>…  코드를 바꾼 뒤 재시작(이름 여럿 — 차례로. launchd 는 watch 없이 뜬다)
#   ops/salt.sh logs <이름>      로그 꼬리
#   ops/salt.sh plist <이름>     up 이 등록할 launchd plist 를 등록 없이 출력(검토용)
#   ops/salt.sh sync            예측 실행 트리(~/.salt-run)를 지금 머지된 main 으로 맞춘다(평소엔 매시 live 가 한다)
#   ops/salt.sh web dev <이름>…  그 zone 을 dev 로(고치는 zone 만 — 나머지는 운영 모드로 둔다)
#   ops/salt.sh web prod [이름]… 그 zone(없으면 여섯 다)을 운영 빌드 + next start 로 — dev 목록에서 뺀다
#   ops/salt.sh usage           도메인 사용 계측 — 최근 8주 주간 활성 · 재개율 · 카드 클릭(`ops/usage-weekly.sql`, 서버 S3d `SRV-REQ-048` FR-7)
#
# 왜 이 스크립트인가: 프로세스가 7개(서버 · 뉴스 워커 · BFF REST · WS · 시세 워커 · 예측 배치 · 웹)인데 서버와 예측만 상시였고
# 나머지는 사람이 기억해서 띄웠다. 2026-11-02 뉴스 워커가 09-29 부터 · BFF 시세 워커도 꺼진 채 발견 — 사용자 "계속 머 까먹어서".
# 데이터를 모으는 프로세스(뉴스 · 시세)는 전부 상시로 둔다. 웹 dev 만 상시가 아니다(빌드 · 재시작이 잦다).
#
# 이름: server · platform · news · bff-rest · bff-ws · bff-worker · forecast · forecast-live · forecast-intraday · forecast-backfill · web · web-investment · web-savings · web-household · web-tips · web-mobile
# platform = Kotlin(`salt-platform`, :4010) — S1 저축부터 화면 경로가 있다(`SRV-REQ-045`). RabbitMQ 는 그 스크립트가 Compose 로 띄운다
# 웹 dev 는 zone 마다 하나(셸 web 3100(2026-11-20 3000 에서 — 3000 은 다른 업무 프로젝트) · 투자 web-investment 3002 — `FE-REQ-053` · 저축 web-savings 3003 — `FE-REQ-056` · 가계부 web-household 3004 — `FE-REQ-057` · 금융 팁 web-tips 3005 — `FE-REQ-058`, 2026-11-13 빠져 있던 것을 넣음). 셸이 도메인 경로를 각 zone 으로 프록시한다
# 휴대폰 PWA web-mobile 3006(`/m/*`) — 2026-11-20 `FE-REQ-071`
# 웹 zone 은 기본 운영 모드(빌드 + next start)다 — dev 서버는 zone 마다 2.4GB(오래 켜 두면 6.6GB) · 고칠 때마다 다섯이 각자 다시 컴파일해
# CPU 478% 까지 갔다. 운영 모드는 zone 당 150MB · CPU 거의 0(2026-11-20 실측). 고치는 zone 만 `web dev <이름>` — 목록은 $WEB_DEV_FILE.
# 운영 모드는 zone 별 정적 경로(`ZONE_STATIC=per-zone`, dev 와 같은 `/investment-static` 프록시) — `pnpm static:merge` 없이 셸이 그대로 프록시한다
set -u
ROOT="${0:A:h:h}"
UID_NUM="$(id -u)"
AGENTS="$HOME/Library/LaunchAgents"
LOGS="$HOME/Library/Logs"
# 예측 배치 실행 트리 — 개발 트리(브랜치 · 커밋 안 한 수정)가 아니라 머지된 main 에서 돈다(OPS-002 · 2026-11-17).
# 개발 트리에서 돌던 동안 기능 브랜치 커밋이 밤새 동결 재생을 막았고, 실시간 행엔 다른 코드로 낸 값에 적합 커밋 이름표가 붙었다.
# 매시 live 가 끝에 ops/sync-run.sh 로 origin/main 을 따라간다. 서버 · BFF · 웹은 아직 개발 트리(뜰 때 한 번 읽고 계속 도는 프로세스)
RUN="$HOME/.salt-run"
# node 는 루트 `.node-version` 을 따른다 — 부른 셸의 node(fnm 기본 26 등)가 plist 에 박히지 않게(2026-11-16 새 맥).
# :A — 심볼릭 링크를 실제 경로로. fnm 의 `command -v node` 는 셸마다 생겼다 사라지는 multishell 경로라 plist 에 박히면 재부팅 뒤 node 가 없다
NODE_BIN=""
if command -v fnm >/dev/null 2>&1 && [[ -f "$ROOT/.node-version" ]]; then
  NODE_BIN="$(fnm exec --using="$ROOT/.node-version" -- zsh -c 'command -v node' 2>/dev/null)"
fi
NODE_DIR="${${NODE_BIN:-$(command -v node 2>/dev/null || echo /usr/local/bin/node)}:A:h}"
# ~/.local/bin — Claude Code CLI 설치 위치. 서버가 해설 다듬기 로컬 CLI 를 PATH 에서 찾는다(`SRV-REQ-050` FR-2).
# 없으면 nvm 경로의 codex 만 잡히거나 전부 Gemini 로 간다
LAUNCH_PATH="$NODE_DIR:$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"

# 이름 → launchd 라벨 · 실행 스크립트 · 포트(없으면 -) · 헬스 주소(없으면 -) · 로그
typeset -A LABEL SCRIPT PORT HEALTH LOG
LABEL=(server com.salt.server platform com.salt.platform news com.salt.news bff-rest com.salt.bff-rest bff-ws com.salt.bff-ws bff-worker com.salt.bff-worker forecast com.salt.forecast-daily forecast-live com.salt.forecast-live forecast-intraday com.salt.forecast-intraday forecast-backfill com.salt.forecast-backfill)
SCRIPT=(server "$ROOT/salt-server/ops/run-server.sh" platform "$ROOT/salt-platform/ops/run-platform.sh" news "$ROOT/salt-server/ops/run-news.sh"
        bff-rest "$ROOT/bff/ops/run.sh rest" bff-ws "$ROOT/bff/ops/run.sh ws" bff-worker "$ROOT/bff/ops/run.sh worker"
        forecast "$RUN/salt-forecast/ops/daily.sh" forecast-live "$RUN/salt-forecast/ops/live.sh" forecast-intraday "$RUN/salt-forecast/ops/intraday.sh" forecast-backfill "$RUN/salt-forecast/ops/backfill.sh")
PORT=(server 4000 platform 4010 news - bff-rest 4001 bff-ws 4002 bff-worker - forecast - forecast-live - forecast-intraday - forecast-backfill - web 3100 web-investment 3002 web-savings 3003 web-household 3004 web-tips 3005 web-mobile 3006)
HEALTH=(server http://localhost:4000/health platform http://localhost:4010/actuator/health bff-rest http://localhost:4001/health)
LOG=(server "$LOGS/salt-server.log" platform "$LOGS/salt-platform.log" news "$LOGS/salt-news.log" bff-rest "$LOGS/salt-bff-rest.log" bff-ws "$LOGS/salt-bff-ws.log"
     bff-worker "$LOGS/salt-bff-worker.log" forecast "$LOGS/salt-forecast-daily.log" forecast-live "$LOGS/salt-forecast-live.log" forecast-intraday "$LOGS/salt-forecast-intraday.log" forecast-backfill "$LOGS/salt-forecast-backfill.log" web "$LOGS/salt-web.log"
     web-investment "$LOGS/salt-web-investment.log" web-savings "$LOGS/salt-web-savings.log"
     web-household "$LOGS/salt-web-household.log" web-tips "$LOGS/salt-web-tips.log" web-mobile "$LOGS/salt-web-mobile.log")
# 포트 없는 상시 프로세스를 수동으로 띄웠는지 알아보는 명령줄 조각
typeset -A PATTERN
PATTERN=(news "workers/news-crawler.worker" bff-worker "workers/price-updater.worker")
ORDER=(server platform news bff-rest bff-ws bff-worker forecast forecast-live forecast-intraday forecast-backfill web web-investment web-savings web-household web-tips web-mobile)
# launchd 가 아니라 pnpm dev 로 띄우는 zone 앱(이름 = pnpm 필터)
DEV_APPS=(web web-investment web-savings web-household web-tips web-mobile)
is_dev() { (( ${DEV_APPS[(Ie)$1]} )); }
# dev 로 띄울 zone 목록(한 줄에 하나) — 없으면 여섯 다 운영 모드
WEB_DEV_FILE="$HOME/.salt-web-dev"
wants_dev() { [[ -f $WEB_DEV_FILE ]] && grep -qx "$1" "$WEB_DEV_FILE"; }
SERVICES=(server platform news bff-rest bff-ws bff-worker forecast forecast-live forecast-intraday forecast-backfill)

say() { print -r -- "$*"; }

plist_of() { print -r -- "$AGENTS/${LABEL[$1]}.plist"; }

# launchd plist 를 만든다. 예측 배치는 매시(StartInterval) · 나머지는 KeepAlive
write_plist() {
  local name=$1 label=${LABEL[$1]} out
  out=${2:-$(plist_of "$name")}
  local args="" part
  for part in /bin/zsh ${(z)SCRIPT[$name]}; do args+="    <string>$part</string>"$'\n'; done
  local schedule
  if [[ $name == forecast ]]; then
    schedule="  <key>StartInterval</key><integer>3600</integer>"
  elif [[ $name == forecast-live ]]; then
    # 정각 기준 매시 2분 — 단타 예측은 봉 마감 뒤 15분 안에만 쓴다(FC-REQ-028 FR-1)
    schedule="  <key>StartCalendarInterval</key><dict><key>Minute</key><integer>2</integer></dict>"
  elif [[ $name == forecast-intraday ]]; then
    # 5분마다 — 장중 기저율 문턱(base-rate@3)은 5분봉 마감마다 바뀐다(FC-REQ-028 FR-7). 서버는 15분 넘게 묵은 문턱을 안 본다
    schedule="  <key>StartInterval</key><integer>300</integer>"
  elif [[ $name == forecast-backfill ]]; then
    # 매시 — 과거 빈 구간 메우기 · 데이터가 찬 뒤 한 번 도는 국내 백테스트. 세션 셸에서 띄운 1회 백필이 세션과 함께 죽었다(2026-11-16)
    schedule="  <key>StartInterval</key><integer>3600</integer>"
  else
    schedule="  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>30</integer>"
  fi
  # 예측 배치만 — 실행 트리에서 개발 트리를 찾는 길(리포트 옮기기 · 서버 npm). 다른 서비스 plist 는 그대로 둔다(바뀌면 재시작된다)
  local devroot=""
  [[ $name == forecast* ]] && devroot="<key>SALT_DEV_ROOT</key><string>$ROOT</string>"
  local stdlog="$LOGS/$label.launchd.log"
  [[ $name == server ]] && stdlog="$LOGS/salt-server.launchd.log"
  [[ $name == forecast ]] && stdlog="$LOGS/salt-forecast-daily.log"
  [[ $name == forecast-live ]] && stdlog="$LOGS/salt-forecast-live.log"
  [[ $name == forecast-intraday ]] && stdlog="$LOGS/salt-forecast-intraday.log"
  [[ $name == forecast-backfill ]] && stdlog="$LOGS/salt-forecast-backfill.log"
  cat > "$out" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<!-- ops/salt.sh 가 만든다 — 손으로 고치지 말고 스크립트를 고친다 -->
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key>
  <array>
$args  </array>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>$LAUNCH_PATH</string>$devroot</dict>
  <key>RunAtLoad</key><true/>
$schedule
  <key>StandardOutPath</key><string>$stdlog</string>
  <key>StandardErrorPath</key><string>$stdlog</string>
</dict>
</plist>
EOF
}

loaded() { launchctl print "gui/$UID_NUM/${LABEL[$1]}" >/dev/null 2>&1; }
agent_pid() { launchctl print "gui/$UID_NUM/${LABEL[$1]}" 2>/dev/null | awk '/^\tpid = /{print $3; exit}'; }
port_pid() { lsof -nP -tiTCP:"$1" -sTCP:LISTEN 2>/dev/null | head -1; }
# 웹 zone 을 특정 주소에만 묶을 때(이름 → 주소). 2026-11-20 셸을 3000 → 3100 으로 옮겨 다른 업무 프로젝트(3000)와 겹치지 않으니 비워 둔다 —
# 겹치는 포트가 생기면 여기 `(web 127.0.0.1)` 처럼 넣는다(그 프로젝트 vite 는 [::1] 만 잡았다)
typeset -A WEB_HOST=()
web_pid() { local h=${WEB_HOST[$1]:-}; if [[ -n $h ]]; then lsof -nP -tiTCP@"$h":"${PORT[$1]}" -sTCP:LISTEN 2>/dev/null | head -1; else port_pid "${PORT[$1]}"; fi; }
host_flag() { [[ -n ${WEB_HOST[$1]:-} ]] && print -r -- "-H ${WEB_HOST[$1]}"; }
cmd_of() { ps -p "$1" -o command= 2>/dev/null; }
# 포트 · 패턴으로 찾은 프로세스가 이 저장소 것인가
is_salt() { [[ "$(cmd_of "$1")" == *"$ROOT"* ]] || [[ "$(lsof -a -p "$1" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p')" == "$ROOT"* ]]; }
manual_pid() {
  local name=$1 p
  if [[ ${PORT[$name]} != - ]]; then p=$(port_pid ${PORT[$name]}); else p=$(pgrep -f "${PATTERN[$name]:-__none__}" | head -1); fi
  [[ -n $p ]] && print -r -- "$p"
}

# 실행 트리가 없으면 만든다 — origin/main 을 분리 HEAD 로(main 브랜치는 개발 트리가 잡고 있을 수 있다). .env 는 개발 트리 것을 가리킨다
ensure_run_tree() {
  if [[ ! -e $RUN/.git ]]; then
    git -C "$ROOT" fetch -q origin main || { say "  ✗ 실행 트리 — origin fetch 실패"; return 1; }
    git -C "$ROOT" worktree add -q --detach "$RUN" origin/main || { say "  ✗ 실행 트리 — worktree 만들기 실패"; return 1; }
    say "  ▲ 실행 트리 $RUN ($(git -C "$RUN" rev-parse --short HEAD))"
  fi
  [[ -e $RUN/salt-forecast/.env ]] || ln -s "$ROOT/salt-forecast/.env" "$RUN/salt-forecast/.env"
}

start_service() {
  local name=$1 replace=$2
  if loaded "$name"; then
    # plist 가 이 스크립트가 만들 것과 다르면(실행 경로 · 환경이 바뀜) 다시 올린다 — 안 그러면 옛 경로로 계속 돈다(2026-11-17)
    local want; want=$(mktemp)
    write_plist "$name" "$want"
    if cmp -s "$want" "$(plist_of "$name")"; then
      rm -f "$want"; say "  ✓ $name — 이미 launchd 에 있다"; return
    fi
    launchctl bootout "gui/$UID_NUM/${LABEL[$name]}" 2>/dev/null || launchctl unload "$(plist_of "$name")"
    mv "$want" "$(plist_of "$name")"
    launchctl bootstrap "gui/$UID_NUM" "$(plist_of "$name")" 2>/dev/null || launchctl load "$(plist_of "$name")"
    say "  ↻ $name — plist 가 바뀌어 다시 올렸다"
    return
  fi
  local holder; holder=$(manual_pid "$name")
  if [[ -n $holder ]]; then
    if ! is_salt "$holder"; then
      say "  ✗ $name — 포트 ${PORT[$name]} 를 다른 프로젝트가 쓴다(PID $holder: $(cmd_of "$holder" | cut -c1-80)). 건너뜀"
      return
    fi
    if [[ $replace != 1 ]]; then
      say "  • $name — 수동으로 떠 있다(PID $holder). 그대로 둔다 — launchd 로 바꾸려면 'up --replace'"
      return
    fi
    say "  ↻ $name — 수동 프로세스(PID $holder)를 내리고 launchd 로"
    pkill -P "$holder" 2>/dev/null; kill "$holder" 2>/dev/null
    # tsx watch 는 부모 · 자식 둘이다 — 같은 명령줄을 다 내린다
    [[ -n ${PATTERN[$name]:-} ]] && pkill -f "${PATTERN[$name]}" 2>/dev/null
    sleep 2
  fi
  write_plist "$name"
  launchctl bootstrap "gui/$UID_NUM" "$(plist_of "$name")" 2>/dev/null || launchctl load "$(plist_of "$name")"
  say "  ▲ $name — launchd 에 올렸다(${LABEL[$name]})"
}

# dev 예열 — zone dev 서버는 라우트를 처음 열 때 그 자리에서 컴파일한다(첫 방문 2~3초, 운영 빌드는 DCL 38ms — 2026-11-20 실측).
# 띄운 직후 주요 화면을 한 번씩 불러 컴파일해 둔다. 로그인 안 한 요청이라 화면은 비어도 모듈 컴파일은 같다. 주소는 127.0.0.1(다른 프로젝트 vite 가 localhost 를 잡는 때가 있다)
typeset -A WARM=(
  web "/home /settings /alerts"
  web-investment "/investments /investments/005930 /portfolio /plan /coach/chat /coach/report"
  web-savings "/goals /goals/new"
  web-household "/household /household/new /household/budget"
  web-tips "/tips"
  web-mobile "/m/login /m/home /m/goals"
)

warm_dev() {
  local name=$1 port=${PORT[$1]} route i
  for i in {1..60}; do curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$port/" && break; sleep 2; done
  for route in ${=WARM[$name]}; do curl -s -o /dev/null --max-time 180 "http://127.0.0.1:$port$route"; done
}

# 운영 모드 — 빌드(수 분) 뒤 next start. 기동 명령을 기다리게 하지 않게 뒤에서. 빌드가 실패하면 로그에 남고 포트는 빈다
start_prod() {
  local name=$1 port=${PORT[$1]} holder; holder=$(web_pid "$1")
  if [[ -n $holder ]]; then
    if is_salt "$holder"; then say "  ✓ $name — 떠 있다(PID $holder)"; else say "  ✗ $name — $port 을 다른 프로젝트가 쓴다(PID $holder). 건너뜀"; fi
    return
  fi
  (cd "$ROOT/salt-microFe" && ZONE_STATIC=per-zone nohup zsh -c "pnpm --filter $name exec next build && pnpm --filter $name exec next start -p $port $(host_flag "$name")" >"${LOG[$name]}" 2>&1 &)
  say "  ▲ $name — 운영 모드(빌드 뒤 next start, $port · 로그 ${LOG[$name]})"
}

# zone 하나 띄우기 — dev 목록에 있으면 dev, 아니면 운영
start_web() { if wants_dev "$1"; then start_dev "$1"; else start_prod "$1"; fi; }

start_dev() {
  local name=$1 port=${PORT[$1]} holder; holder=$(web_pid "$1")
  if [[ -n $holder ]]; then
    if is_salt "$holder"; then say "  ✓ $name — 떠 있다(PID $holder)"; else say "  ✗ $name — $port 을 다른 프로젝트가 쓴다(PID $holder). 건너뜀"; fi
    return
  fi
  (cd "$ROOT/salt-microFe" && nohup pnpm --filter "$name" dev ${=$(host_flag "$name")} >"${LOG[$name]}" 2>&1 &)
  # 예열은 뒤에서 — 기동 명령을 기다리게 하지 않는다
  (warm_dev "$name" >/dev/null 2>&1 &)
  say "  ▲ $name — pnpm --filter $name dev ($port, 로그 ${LOG[$name]}) · 주요 화면 예열 중"
}

latest() {
  # 데이터 신선도 — 이것이 "프로세스는 떠 있는데 안 모은다"를 잡는다
  local url; url=$(sed -n 's/^DATABASE_URL="\{0,1\}\([^"?]*\).*/\1/p' "$ROOT/salt-server/.env" 2>/dev/null | head -1)
  [[ -z $url ]] && { say "  (DB 주소 없음 — salt-server/.env)"; return; }
  # 기준을 넘으면 ✗ — 뉴스는 매시 수집(3시간), 코인 시세는 서버 워커가 분 단위로 갱신(10분)
  psql "$url" -At -F '|' -c "
    select '뉴스 마지막 수집', to_char(max(created_at) + interval '9 hours','MM-DD HH24:MI'),
           round(extract(epoch from now() at time zone 'utc' - max(created_at))/3600) || '시간 전',
           case when max(created_at) < now() at time zone 'utc' - interval '3 hours' then '✗' else 'ok' end
      from news_articles
    union all
    -- AI 경로 본문(SRV-REQ-058 · F017 v4 2a) — 켜진 매체 RSS 원문. timestamptz 열이라 now() 그대로
    select 'AI 본문(매체 RSS) 마지막 받음', to_char(max(fetched_at) at time zone 'Asia/Seoul','MM-DD HH24:MI'),
           round(extract(epoch from now() - max(fetched_at))/3600) || '시간 전',
           case when max(fetched_at) < now() - interval '12 hours' then '✗' else 'ok' end
      from news_ai_body where via <> 'dart' and status = 'ok'
    union all
    -- DART 공시 원문(F017 v4 2b) — 영업일에만 나온다. 3일(주말 + 하루) 넘게 없으면 ✗(키 · 한도 · 장애)
    select 'DART 공시 마지막 받음', to_char(max(fetched_at) at time zone 'Asia/Seoul','MM-DD HH24:MI'),
           round(extract(epoch from now() - max(fetched_at))/3600) || '시간 전',
           case when max(fetched_at) is null or max(fetched_at) < now() - interval '3 days' then '✗' else 'ok' end
      from news_ai_body where via = 'dart'
    union all
    select '코인 시세 마지막 갱신', to_char(max(price_updated_at) + interval '9 hours','MM-DD HH24:MI'),
           round(extract(epoch from now() at time zone 'utc' - max(price_updated_at))/60) || '분 전',
           case when max(price_updated_at) < now() at time zone 'utc' - interval '10 minutes' then '✗' else 'ok' end
      from market_assets where asset_type = 'crypto'
    union all
    -- 국내 시황/공시 제목(F016 단계 B) — 시장 전체를 07~20시 2분 · 밤 30분. 종목 걸린 제목만 쌓여 밤 · 주말엔 성기다 → 6시간
    select '국내 시황 제목 마지막 수집', to_char(max(collected_at) + interval '9 hours','MM-DD HH24:MI'),
           round(extract(epoch from now() at time zone 'utc' - max(collected_at))/3600) || '시간 전',
           case when max(collected_at) is null or max(collected_at) < now() at time zone 'utc' - interval '6 hours' then '✗' else 'ok' end
      -- 매분 수집만 — 백필(F017 단계 6)은 옛 제목을 지금 받아 max 를 덮는다. 게시 뒤 하루 안에 받은 행 · 최근 8일 게시(KR_NEWS_LIVE_LAG_MS)
      from kr_news_title
     where published_at > now() at time zone 'utc' - interval '8 days'
       and collected_at < published_at + interval '1 day'
    union all
    -- 국내 장중 수급 · 업종 지수 — 장중에만 돈다. 장 밖엔 멈춘 게 정상이라 ✗ 없이 시각만(·)
    select '국내 프로그램 매매 마지막 수집', to_char(max(collected_at) + interval '9 hours','MM-DD HH24:MI'),
           round(extract(epoch from now() at time zone 'utc' - max(collected_at))/60) || '분 전', '·'
      from kr_flow_intraday
    union all
    select '국내 업종 지수 마지막 갱신', to_char(max(updated_at) + interval '9 hours','MM-DD HH24:MI'),
           round(extract(epoch from now() at time zone 'utc' - max(updated_at))/60) || '분 전', '·'
      from kr_sector_index_quote
    union all
    -- 지수 · 업종 일별(F016 단계 C — β 재료). 평일 16:05 하루 한 번 → 4일(주말 · 휴일 넘김) 넘으면 ✗
    select '국내 지수 일별 마지막 갱신', to_char(max(updated_at) + interval '9 hours','MM-DD HH24:MI'),
           round(extract(epoch from now() at time zone 'utc' - max(updated_at))/3600) || '시간 전',
           case when max(updated_at) is null or max(updated_at) < now() at time zone 'utc' - interval '4 days' then '✗' else 'ok' end
      from kr_sector_index_daily
    union all
    -- 등락 분해 β · σ(예측 move_beta) — 매일 회차. 3일 넘으면 서버가 β 를 버리기 전(7일)에 알린다
    select '등락 분해 β 마지막 as_of', to_char(max(as_of) at time zone 'Asia/Seoul','MM-DD HH24:MI'),
           round(extract(epoch from now() - max(as_of))/3600) || '시간 전',
           case when max(as_of) is null or max(as_of) < now() - interval '3 days' then '✗' else 'ok' end
      from forecast.move_beta
    union all
    -- 조건부 기저율 · 점검 문턱(예측 base_rate, FC-REQ-028 FR-2) — 매일 회차. 3일 넘으면 점검이 묵은 종가로 조건을 판정한다
    select '기저율 마지막 as_of', to_char(max(as_of) at time zone 'Asia/Seoul','MM-DD HH24:MI'),
           round(extract(epoch from now() - max(as_of))/3600) || '시간 전',
           case when max(as_of) is null or max(as_of) < now() - interval '3 days' then '✗' else 'ok' end
      from forecast.base_rate_stat
    union all
    -- 판단 라벨 등급(예측 judgment_tier, FC-REQ-028 FR-6) — 매일 회차. 3일 넘으면 서버가 전부 참고로 읽는다
    select '등급 마지막 as_of', to_char(max(run_as_of) at time zone 'Asia/Seoul','MM-DD HH24:MI'),
           round(extract(epoch from now() - max(run_as_of))/3600) || '시간 전',
           case when max(run_as_of) is null or max(run_as_of) < now() - interval '3 days' then '✗' else 'ok' end
      from forecast.judgment_tier
    union all
    -- 단타 방향 확률 시험(예측 short_direction, FC-REQ-028 FR-1) — 매일 회차. 3일 넘으면 서버가 시나리오 칸을 stale 로 닫는다
    select '단타 확률 시험 마지막', to_char(max(run_as_of) at time zone 'Asia/Seoul','MM-DD HH24:MI'),
           round(extract(epoch from now() - max(run_as_of))/3600) || '시간 전',
           case when max(run_as_of) is null or max(run_as_of) < now() - interval '3 days' then '✗' else 'ok' end
      from forecast.short_horizon_test
    union all
    -- 오늘 등락 한 줄(③ — F016 단계 D · FEATURE-016 관측). 카드 날에만 생기는 행이라 ✗ 없이 개수만(·) — 통과 · 검사 막음 · LLM 실패(오늘 KST).
    -- 나빠짐 판정은 주간 리포트 move-explain-*.md(시도 ≥ 10 · 막은 비율 > 30%)
    select '오늘 등락 한 줄(오늘)', coalesce(to_char(max(generated_at) at time zone 'Asia/Seoul','MM-DD HH24:MI'), '없음'),
           '통과 ' || count(*) filter (where gate = 'ok') || ' · 검사 막음 ' || count(*) filter (where gate <> 'ok')
             || ' · LLM 실패 ' || (select count(*) from llm_call_logs where purpose = 'move_summary' and not ok
                                    and requested_at >= date_trunc('day', now() at time zone 'Asia/Seoul') - interval '9 hours'),
           '·'
      from move_explanation where trade_date = (now() at time zone 'Asia/Seoul')::date
  " 2>/dev/null | while IFS='|' read -r label at ago mark; do printf "  %-2s %s %s (%s)\n" "$mark" "$label" "$at" "$ago"; done || say "  (DB 조회 실패)"
}

# 수집 · 판단 점검(OPS-003) — "프로세스는 떠 있고 시각도 최신인데 구멍이 있다"를 센다. 코인 · 국내 같은 줄 넷 + 3종 결함 · KIS 한도 · 수면.
# 쿼리는 읽기 전용 · 실패하면 그 줄만 `?`. 국내 유니버스 = 오늘 추적 목록 스냅샷(DB-REQ-044 — kr_stock_quotes 는 밀려난 종목이 남는다)
collection() {
  local KR_TOP_N; KR_TOP_N=$(sed -n 's/^KIS_UNIVERSE_TOP_N=\([0-9]*\).*/\1/p' "$ROOT/salt-server/.env" 2>/dev/null | head -1); KR_TOP_N=${KR_TOP_N:-50}
  local url; url=$(sed -n 's/^DATABASE_URL="\{0,1\}\([^"?]*\).*/\1/p' "$ROOT/salt-server/.env" 2>/dev/null | head -1)
  [[ -z $url ]] && return
  say "  — 수집 점검 (코인 | 국내)"
  psql "$url" -At -F '|' -v ON_ERROR_STOP=0 -v kr_top_n="$KR_TOP_N" -f "$ROOT/ops/collection-status.sql" 2>/dev/null | while IFS='|' read -r label crypto kr; do printf "  %-14s %-34s | %s\n" "$label" "${crypto:-?}" "${kr:-?}"; done
  # 서버 로그 줄 — 지표 저장소가 없어 로그가 지표다(재시작하면 그 뒤부터)
  local log; log=$(ls -t "$LOGS"/salt-server.log* 2>/dev/null | head -1)
  [[ -z $log ]] && return
  local plain; plain=$(sed 's/\x1b\[[0-9;]*m//g' "$log" 2>/dev/null)
  local triad; triad=$(print -r -- "$plain" | grep -a '3종 결함 10분' | tail -1)
  if [[ -z $triad ]]; then say "  ?  3종 결함 — 서버 줄 없음(재시작 뒤 10분 안)"
  else local n=${triad##*합 }; [[ $n == 0 ]] && say "  ok 3종 결함 0 (${triad[1,16]})" || say "  ✗  3종 결함 $n — ${triad#*10분: }"; fi
  # KIS 한도 — 최근 6줄(1시간) 호출 · 초과 합
  local kis; kis=$(print -r -- "$plain" | grep -a 'KIS 10분' | tail -6 | grep -oE '[A-Z0-9]+ [0-9]+/[0-9]+/[0-9]+' | awk '{split($2,a,"/"); c+=a[1]; r+=a[3]} END {if (c>0) printf "%d %d %.1f", c, r, r*100/c}')
  if [[ -z $kis ]]; then say "  ·  KIS 한도 — 최근 1시간 호출 없음"
  else local parts=(${=kis}); (( ${parts[2]} * 100 > ${parts[1]} )) && m="✗" || m="ok"; say "  $m KIS 한도 초과 ${parts[3]}% (최근 1시간 호출 ${parts[1]} · 초과 ${parts[2]})"; fi
  # 수면 — 마지막 깸과 그 뒤 따라잡기 끝
  local wake end; wake=$(print -r -- "$plain" | grep -a '💤→☀️' | tail -1); end=$(print -r -- "$plain" | grep -a '깸 따라잡기 끝' | tail -1)
  if [[ -z $wake ]]; then say "  ·  수면 — 재시작 뒤 없음"
  elif [[ -n $end && ${end[1,19]} > ${wake[1,19]} ]] || [[ ${end[1,19]} == ${wake[1,19]} ]]; then say "  ok ${${wake#*수면 }%% —*} — 따라잡기 끝 ${end[12,16]}"
  else
    local ws; ws=$(date -j -f '%Y-%m-%d %H:%M:%S' "${wake[1,19]}" +%s 2>/dev/null || echo 0)
    (( $(date +%s) - ws > 1800 )) && say "  ✗  ${${wake#*수면 }%% —*} — 깬 지 30분 넘게 따라잡기 안 끝남" || say "  ·  ${${wake#*수면 }%% —*} — 따라잡는 중"
  fi
}

# 패널 칸 채움 점검(OPS-004) — 마지막 실측 회차만 읽는다(서버 워커가 12:30 · 16:30 KST 에 추적 종목 전부의 패널을 부른다)
panel_cells() {
  local url; url=$(sed -n 's/^DATABASE_URL="\{0,1\}\([^"?]*\).*/\1/p' "$ROOT/salt-server/.env" 2>/dev/null | head -1)
  [[ -z $url ]] && return
  say "  — 패널 칸 채움 (코인 | 국내)"
  psql "$url" -At -F '|' -v ON_ERROR_STOP=0 -f "$ROOT/ops/panel-cells.sql" 2>/dev/null | while IFS='|' read -r _ label crypto kr; do printf "  %-14s %-34s | %s\n" "$label" "${crypto:-?}" "${kr:-?}"; done
}

status() {
  say "SALT 상태 — $(date '+%m-%d %H:%M')"
  printf "  %-15s %-8s %-8s %-6s %s\n" 이름 방식 PID 포트 헬스
  local name pid how port h
  for name in $ORDER; do
    port=${PORT[$name]}; h=""
    if is_dev "$name"; then
      pid=$(web_pid "$name"); how=운영; wants_dev "$name" && how=dev
      [[ -n $pid ]] && ! is_salt "$pid" && { how=남의것; }
    elif loaded "$name"; then
      pid=$(agent_pid "$name"); how=launchd
      [[ -z $pid && $name == forecast ]] && pid="(매시)"
      [[ -z $pid && $name == forecast-live ]] && pid="(매시 2분)"
      [[ -z $pid && $name == forecast-intraday ]] && pid="(5분마다)"
      [[ -z $pid && $name == forecast-backfill ]] && pid="(매시)"
    else
      pid=$(manual_pid "$name"); how=수동
      [[ -n $pid ]] && ! is_salt "$pid" && how=남의것
    fi
    [[ -z $pid ]] && { how="—"; pid="꺼짐"; }
    if [[ -n ${HEALTH[$name]:-} ]]; then
      h=$(curl -s -o /dev/null -m 3 -w '%{http_code}' "${HEALTH[$name]}" 2>/dev/null); [[ $h == 200 ]] && h="ok" || h="✗ ${h:-응답 없음}"
    fi
    printf "  %-15s %-8s %-8s %-6s %s\n" "$name" "$how" "$pid" "$port" "$h"
  done
  pg_isready -q -h localhost -p 5432 && say "  postgres    ok" || say "  postgres    ✗ 꺼짐 — brew services start postgresql"
  run_tree
  latest
  collection
  panel_cells
}

# 예측 실행 트리 — 머지된 main 보다 뒤처졌거나(매시 동기화가 다른 배치 때문에 미뤘거나 fetch 실패) 손댄 소스가 있으면 ✗
run_tree() {
  [[ -e $RUN/.git ]] || { say "  ✗ 예측 실행 트리 없음 — ops/salt.sh up"; return; }
  local head main behind dirty
  head=$(git -C "$RUN" rev-parse --short HEAD); main=$(git -C "$RUN" rev-parse --short origin/main 2>/dev/null)
  behind=$(git -C "$RUN" rev-list --count HEAD..origin/main 2>/dev/null)
  dirty=$(git -C "$RUN" status --porcelain -- salt-forecast/src salt-forecast/pyproject.toml salt-forecast/uv.lock | wc -l | tr -d ' ')
  if [[ ${behind:-0} == 0 && $dirty == 0 ]]; then say "  ok 예측 실행 트리 $head = origin/main"
  else say "  ✗ 예측 실행 트리 $head — origin/main($main)보다 ${behind:-?}커밋 뒤 · 손댄 소스 $dirty (ops/salt.sh sync)"; fi
}

down_one() {
  local name=$1
  if is_dev "$name"; then
    local p; p=$(web_pid "$name")
    if [[ -n $p ]] && is_salt "$p"; then pkill -P "$p" 2>/dev/null; kill "$p"; say "  ▼ $name"; else say "  · $name — 안 떠 있다"; fi
    return
  fi
  if loaded "$name"; then
    launchctl bootout "gui/$UID_NUM/${LABEL[$name]}" 2>/dev/null || launchctl unload "$(plist_of "$name")"
    say "  ▼ $name — launchd 에서 내렸다(다음 'up' 때 다시 올라간다)"
  else
    say "  · $name — launchd 에 없다"
  fi
}

valid() { (( ${ORDER[(Ie)$1]} )) || { say "모르는 이름: $1 — ${ORDER[*]}"; exit 2; }; }

case "${1:-status}" in
  up)
    replace=0; [[ "${2:-}" == --replace ]] && replace=1
    pg_isready -q -h localhost -p 5432 || say "  ! postgres 가 꺼져 있다 — brew services start postgresql 먼저"
    say "켜기"
    ensure_run_tree
    for name in $SERVICES; do start_service "$name" "$replace"; done
    for name in $DEV_APPS; do start_web "$name"; done
    sleep 4
    status ;;
  web)
    # 고치는 zone 만 dev — 나머지는 운영 모드(램 · CPU, 2026-11-20)
    mode="${2:-}"; [[ $mode == dev || $mode == prod ]] || { say "ops/salt.sh web dev <이름>… | web prod [이름]…"; exit 2; }
    names=("${@:3}"); (( ${#names} )) || { [[ $mode == prod ]] && names=($DEV_APPS) || { say "dev 로 띄울 zone 이름을 주세요 — ${DEV_APPS[*]}"; exit 2; }; }
    for name in $names; do is_dev "$name" || { say "웹 zone 이 아니다: $name — ${DEV_APPS[*]}"; exit 2; }; done
    touch "$WEB_DEV_FILE"
    for name in $names; do
      grep -vx "$name" "$WEB_DEV_FILE" > "$WEB_DEV_FILE.tmp"; mv "$WEB_DEV_FILE.tmp" "$WEB_DEV_FILE"
      [[ $mode == dev ]] && print -r -- "$name" >> "$WEB_DEV_FILE"
      down_one "$name"; sleep 1; start_web "$name"
    done ;;
  status) status ;;
  sync)
    # 개발 트리의 동기화 스크립트로 — 실행 트리에 아직 그 파일이 없는 첫 맞춤(머지 직후)도 되게
    ensure_run_tree && SALT_DEV_ROOT="$ROOT" SALT_RUN_ROOT="$RUN" /bin/zsh "$ROOT/salt-forecast/ops/sync-run.sh"; run_tree ;;
  down)
    if [[ -n "${2:-}" ]]; then valid "$2"; down_one "$2"; else for name in ${(Oa)ORDER}; do down_one "$name"; done; fi ;;
  restart)
    # 이름을 여러 개 받는다(`restart server bff-rest`) — 전엔 첫 이름만 재기동하고 나머지를 조용히 버렸다(2026-11-18 F006 머지 뒤 bff-rest 가 옛 코드로 남음)
    valid "${2:-}"
    for name in "${@:2}"; do valid "$name"; done
    for name in "${@:2}"; do
      if is_dev "$name"; then down_one "$name"; sleep 1; start_web "$name"
      elif loaded "$name"; then
        # kickstart -k 를 쓰지 않는다 — 옛 node 가 종료(DB 연결 닫기) 중일 때 새 프로세스가 떠 EADDRINUSE 로 죽고,
        # launchd 가 재시도를 미뤄 1~2분 꺼져 있었다(2026-11-02 실측). 내리고 · 비기를 확인하고 · 올린다
        down_one "$name" >/dev/null
        for _ in {1..40}; do
          [[ -z "$(manual_pid "$name")" ]] && break
          sleep 0.5
        done
        [[ -n "$(manual_pid "$name")" ]] && say "  ! $name — 20초 뒤에도 옛 프로세스가 남아 있다(PID $(manual_pid "$name")). 시작 스크립트가 정리한다"
        # 교체 모드(1) — 옛 프로세스가 남았으면 내리고 올린다. 0 이면 "수동으로 떠 있다"로 보고 등록을 건너뛰어 launchd 에서 빠졌다(2026-11-02)
        start_service "$name" 1 >/dev/null && say "  ↻ $name"
      else say "  $name — launchd 에 없다. 'ops/salt.sh up' 먼저"; fi
    done ;;
  logs)
    # -F — 서버 · 뉴스 · BFF 로그는 오늘 날짜 파일의 링크라 자정에 바뀐다(OPS-007). -f 는 어제 파일에 머문다
    valid "${2:-}"; tail -n 50 -F "${LOG[$2]}" ;;
  plist)
    valid "${2:-}"; is_dev "$2" && { say "$2 은 launchd 가 아니다(dev)"; exit 2; }
    write_plist "$2" /dev/stdout ;;
  usage)
    url=$(sed -n 's/^DATABASE_URL="\{0,1\}\([^"?]*\).*/\1/p' "$ROOT/salt-server/.env" 2>/dev/null | head -1)
    [[ -z $url ]] && { say "  (DB 주소 없음 — salt-server/.env)"; exit 1; }
    say "도메인 사용 — 최근 8주(주 = 월요일 시작 · KST)"
    printf "  %-6s %-10s %6s %8s %6s\n" 주 도메인 활성 재개율 클릭
    psql "$url" -At -F '|' -v ON_ERROR_STOP=1 -f "$ROOT/ops/usage-weekly.sql" | while IFS='|' read -r week domain active resume clicks; do
      printf "  %-6s %-10s %6s %8s %6s\n" "$week" "$domain" "$active" "$resume" "$clicks"
    done ;;
  -h|--help|help) sed -n '2,21p' "$0" | sed 's/^# \{0,1\}//' ;;
  *) say "모르는 명령: $1 — up | status | down | restart | web | logs | plist | sync | usage"; exit 2 ;;
esac
