#!/bin/zsh
# 수집 모니터 상시 실행(OPS-006) — launchd `com.salt.collect-monitor` 가 부른다(`ops/salt.sh up` 이 plist 를 만든다).
# 127.0.0.1:4090 · 읽기 전용 역할 collect_monitor_ro(역할은 `up` 이 sql/role.sql 로 맞춘다) · 로그 ~/Library/Logs/salt-collect-monitor.log
set -u
setopt pipefail
cd "$(dirname "$0")" || exit 1
source ../lib-run.sh
[[ -d node_modules/pg ]] || npm ci --silent --no-audit --no-fund || exit 1
stop_stale "src/server.mjs"
wait_port_free 4090
run_supervised salt-collect-monitor node src/server.mjs
