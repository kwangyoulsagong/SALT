-- B5 DART 공시 1년 — 끝난 종목 / 대상
select count(done_at)::float as pos, count(*)::float as target, count(done_at) || ' / ' || count(*) as detail from dart_backfill
