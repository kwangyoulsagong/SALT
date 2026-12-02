#!/bin/zsh
# 로그 회전 결함 주입 시험(OPS-007) — 임시 폴더에서 run_supervised 를 실제 rotatelogs 로 돌린다. 실 로그를 건드리지 않는다.
# 경계: 재기동 2회 뒤 앞 줄이 남는가 · 20M 넘은 옛 기준 파일이 보관되는가 · 링크가 오늘 파일인가 · 보관 기간이 지난 파일만 지우는가
set -u
ROOT=${0:A:h:h}
source "$ROOT/ops/lib-run.sh"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
export LOG_DIR=$T LOG_KEEP_DAYS=14
fail=0
ok() { if eval "$2"; then print "  통과  $1"; else print "  실패  $1"; fail=1; fi }
today=$(date +%Y-%m-%d)

# 옛 방식이 남긴 20M 넘는 기준 파일 · 옛 순환 파일 · 오래된 날짜 파일
head -c 21000000 /dev/zero | tr '\0' 'x' > "$T/svc.log"
print "옛 순환" > "$T/svc.log.1"
print "옛 날짜" > "$T/svc.log.2026-01-01"; touch -t 202601010000 "$T/svc.log.2026-01-01" "$T/svc.log.1"
print "어제쯤" > "$T/svc.log.2026-11-30"   # 기간 안(mtime 지금)

(run_supervised svc print "첫 기동")
(run_supervised svc print "두 번째 기동")
(run_supervised svc print "세 번째 기동")

ok "재기동 2회 뒤 앞 줄이 남는다"        '[[ $(grep -c "기동" "$T/svc.log.$today") == 3 ]]'
ok "기준 이름은 오늘 파일의 링크다"       '[[ $(stat -f %i "$T/svc.log") == $(stat -f %i "$T/svc.log.$today") ]]'
ok "20M 옛 기준 파일은 보관본으로 남는다"  '[[ $(ls "$T"/svc.log.old-* 2>/dev/null | wc -l | tr -d " ") == 1 && $(stat -f %z "$T"/svc.log.old-*) -ge 21000000 ]]'
ok "보관 기간 지난 날짜 파일은 지운다"     '[[ ! -e "$T/svc.log.2026-01-01" ]]'
ok "보관 기간 지난 옛 순환 파일은 지운다"  '[[ ! -e "$T/svc.log.1" ]]'
ok "기간 안 파일은 남긴다"               '[[ -e "$T/svc.log.2026-11-30" ]]'
ok "링크는 보관본을 다시 만들지 않는다"    '[[ $(ls "$T"/svc.log.old-* | wc -l | tr -d " ") == 1 ]]'
# 소비처 — salt.sh collection() 이 고르는 파일 · backfill.sh 게이트가 읽는 묶음이 오늘 줄을 본다
ok "salt.sh 식 ls -t 가 오늘 줄을 고른다"  '[[ $(cat "$(ls -t "$T"/svc.log* | head -1)" | tail -1) == "세 번째 기동" ]]'
exit $fail
