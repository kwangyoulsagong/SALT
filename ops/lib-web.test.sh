#!/bin/zsh
# 웹 zone 빌드 판정 시험(OPS-002, 2026-12-21) — 임시 git 저장소 · 가짜 next. 실 빌드 · 실 launchd 를 건드리지 않는다
set -u
ROOT=${0:A:h:h}
source "$ROOT/ops/lib-web.sh"
T=$(mktemp -d); T=${T:A}; trap 'rm -rf "$T"' EXIT
export WEB_BUILD_LOCK=$T/lock
fail=0
ok() { if eval "$2"; then print "  통과  $1"; else print "  실패  $1"; fail=1; fi }
mkdir -p "$T/r/salt-microFe/apps/a" "$T/r/salt-microFe/apps/b" "$T/r/salt-microFe/packages/ui" "$T/r/bff"
cd "$T/r" && git init -q && print ".next" > .gitignore
print 1 > salt-microFe/apps/a/p.tsx; print 1 > salt-microFe/packages/ui/x.ts; print 1 > bff/s.ts; print 1 > salt-microFe/apps/b/p.tsx
git add -A && git -c user.name=t -c user.email=t@t commit -qm i
# 가짜 next — 부른 횟수를 세고, 겹쳐 돌면 표시를 남긴다. FAIL 파일이 있으면 실패
cat > "$T/next" <<'N'
#!/bin/zsh
print x >> $CNT
mkdir $CNT.busy 2>/dev/null || touch $CNT.overlap   # mkdir 은 원자적 — 동시에 시작해도 하나만 성공한다
sleep ${SLOW:-0}; rmdir $CNT.busy 2>/dev/null
[[ -e $CNT.fail ]] && exit 1
mkdir -p .next && print id > .next/BUILD_ID
N
chmod +x "$T/next"; export CNT=$T/cnt; : > $CNT
n() { wc -l < $CNT | tr -d ' '; }
cd "$T/r/salt-microFe/apps/a"
ensure_built "$T/next" >/dev/null;  ok "처음이면 빌드한다" '[[ $(n) == 1 ]]'
ensure_built "$T/next" >/dev/null;  ok "소스 그대로면 빌드하지 않는다(재부팅)" '[[ $(n) == 1 ]]'
print 2 > "$T/r/bff/s.ts"
ensure_built "$T/next" >/dev/null;  ok "웹 밖이 바뀌면 빌드하지 않는다" '[[ $(n) == 1 ]]'
print 2 > "$T/r/salt-microFe/packages/ui/x.ts"
ensure_built "$T/next" >/dev/null;  ok "공용 패키지 — 커밋 안 한 수정이면 빌드한다" '[[ $(n) == 2 ]]'
print 1 > "$T/r/salt-microFe/packages/ui/new.ts"
ensure_built "$T/next" >/dev/null;  ok "추적 안 하는 새 파일이면 빌드한다" '[[ $(n) == 3 ]]'
rm .next/BUILD_ID
ensure_built "$T/next" >/dev/null;  ok "빌드 결과가 없으면 빌드한다" '[[ $(n) == 4 ]]'
print 3 > "$T/r/salt-microFe/packages/ui/x.ts"; touch $CNT.fail
ensure_built "$T/next" >/dev/null; rc=$?
ok "빌드가 실패하면 실패를 돌려준다" '[[ $rc != 0 ]]'
ok "실패한 빌드를 지금 것으로 치지 않는다" '! built_now "$(web_fingerprint)"'
rm $CNT.fail; print 4 > "$T/r/salt-microFe/packages/ui/x.ts"; export SLOW=1
(cd "$T/r/salt-microFe/apps/a" && ensure_built "$T/next" >/dev/null) & (cd "$T/r/salt-microFe/apps/b" && ensure_built "$T/next" >/dev/null) & wait
ok "두 zone 빌드는 겹치지 않는다" '[[ ! -e $CNT.overlap && -f "$T/r/salt-microFe/apps/a/.next/salt-built" && -f "$T/r/salt-microFe/apps/b/.next/salt-built" ]]'
exit $fail
