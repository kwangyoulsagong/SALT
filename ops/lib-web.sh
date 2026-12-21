#!/bin/zsh
# 웹 zone 빌드 판정(`OPS-002`, 2026-12-21) — `ops/run-web.sh` 가 source 한다. 시험 `ops/lib-web.test.sh`.
# 작업 폴더 = zone 앱 폴더(`salt-microFe/apps/<zone>`)

STAMP=.next/salt-built

# 지금 소스의 지문 — 커밋된 트리 + 커밋 안 한 수정 + 추적 안 하는 파일. 공용 패키지가 모든 zone 에 들어가 salt-microFe 전체로 잰다
web_fingerprint() {
  local top; top=$(git rev-parse --show-toplevel) || return 1
  (
    cd "$top" || exit 1
    git rev-parse HEAD:salt-microFe
    git diff HEAD -- salt-microFe
    git ls-files -z --others --exclude-standard -- salt-microFe | xargs -0 shasum
  ) 2>/dev/null | shasum | cut -d' ' -f1
}

built_now() { [[ -f .next/BUILD_ID && -f $STAMP && "$(<$STAMP)" == "$1" ]]; }

# 빌드가 지금 소스 것이 아니면 빌드한다. 한 번에 하나 — 잠금은 프로세스가 죽으면 저절로 풀린다(zsystem flock)
ensure_built() {
  local next=$1 want lock=${WEB_BUILD_LOCK:-$HOME/.salt-web-build.lock} fd
  want=$(web_fingerprint)
  if built_now "$want"; then print -r -- "[$(date '+%F %T')] 빌드 그대로 — 바로 시작"; return 0; fi
  zmodload zsh/system
  : >> "$lock"
  zsystem flock -f fd "$lock" || return 1
  # 기다리는 동안 소스가 바뀌었을 수 있다 — 빌드 직전 지문으로 남긴다
  want=$(web_fingerprint)
  rm -f $STAMP
  print -r -- "[$(date '+%F %T')] 빌드 시작"
  local rc=0
  "$next" build || rc=$?
  zsystem flock -u $fd
  (( rc == 0 )) || return 1
  print -r -- "$want" > $STAMP
}
