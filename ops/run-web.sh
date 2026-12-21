#!/bin/zsh
# 웹 zone 상시 실행(`OPS-002`, 2026-12-21) — launchd `com.salt.<zone>` 이 부른다(`ops/salt.sh up` 이 plist 를 만든다).
#
#   ops/run-web.sh <zone> <포트> [묶을 주소]
#
# 왜 상시인가: 웹만 nohup 으로 떠서 재부팅마다 꺼졌다(12-18 · 12-21 — 사용자 "웹도 항상 켜도록").
#
# - 소스가 지난 빌드 그대로면 빌드하지 않고 바로 뜬다 — 재부팅마다 여섯이 빌드하면 맥이 몇 분 잡힌다
# - 빌드는 한 번에 하나(잠금). 실패하면 10분 뒤 다시 — launchd 는 30초마다 되살려서 실패한 빌드가 끝없이 돈다
# - `~/.salt-web-dev` 에 적힌 zone 은 재부팅 뒤에도 dev 로 뜬다(고르는 것은 `ops/salt.sh web dev|prod`)
# - next 를 직접 부른다 — pnpm 을 거치면 감싸는 프로세스가 하나 더 생겨 내릴 때 고아가 남을 자리가 는다
# - 체크아웃된 브랜치 코드로 뜬다. 코드를 바꾸면 `ops/salt.sh restart <zone>`
set -u
setopt pipefail
OPS="${0:A:h}"
source "$OPS/lib-run.sh"
source "$OPS/lib-web.sh"

name=${1:?zone 이름} port=${2:?포트} host=${3:-}
cd "$OPS/../salt-microFe/apps/$name" || exit 1
next=./node_modules/.bin/next
flags=(-p "$port"); [[ -n $host ]] && flags+=(-H "$host")

serve() {
  if grep -qx "$name" "${WEB_DEV_FILE:-$HOME/.salt-web-dev}" 2>/dev/null; then
    rm -f $STAMP   # dev 가 .next 를 덮는다 — 운영으로 돌아갈 때 다시 빌드
    exec "$next" dev "${flags[@]}"
  fi
  export ZONE_STATIC=per-zone
  if ! ensure_built "$next"; then
    print -r -- "[$(date '+%F %T')] $name 빌드 실패 — ${WEB_RETRY_SECONDS:-600}초 뒤 다시. 바로 하려면 ops/salt.sh restart $name"
    sleep "${WEB_RETRY_SECONDS:-600}"
    exit 1
  fi
  exec "$next" start "${flags[@]}"
}

wait_port_free "$port"
run_supervised "salt-$name" serve
