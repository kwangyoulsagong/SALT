#!/bin/zsh
# ops/live.sh 시험(FC-REQ-068) — 가짜 uv · 가짜 sync-run.sh 로 순서와 종료 코드만 본다. DB · 네트워크 0
set -u
SRC="${0:A:h}/live.sh"
T=$(mktemp -d); T=${T:A}; trap 'rm -rf "$T"' EXIT
fail=0
check() { if eval "$2"; then print -r -- "ok   $1"; else print -r -- "FAIL $1"; fail=1; fi; }
mkdir -p "$T/fc/ops"; cp "$SRC" "$T/fc/ops/live.sh"
print '#!/bin/zsh\nprint synced >> "${0:h}/log"; exit ${SYNC_RC:-0}' > "$T/fc/ops/sync-run.sh"
cat > "$T/uv" <<'UVEOF'
#!/bin/zsh
print -r -- "$*" >> "${0:h}/fc/ops/log"
[[ "$*" == *"jobs.due"* ]] && exit 1
[[ -n ${FAIL_ON:-} && "$*" == *"$FAIL_ON"* ]] && exit 1
exit 0
UVEOF
chmod +x "$T/uv"
run() { : > "$T/fc/ops/log"; UV="$T/uv" /bin/zsh "$T/fc/ops/live.sh" >/dev/null 2>&1; rc=$?; }

run; check "정상 — 맞추고 0" '[[ $rc == 0 ]] && grep -q synced $T/fc/ops/log'
FAIL_ON="short_direction live" run; check "예측 실패 — 그래도 재생 · 동기화까지 가고 종료 코드 1" '[[ $rc == 1 ]] && grep -q "short_direction replay" $T/fc/ops/log && grep -q synced $T/fc/ops/log'
SYNC_RC=1 run; check "동기화 실패 — 종료 코드 1" '[[ $rc == 1 ]]'
exit $fail
