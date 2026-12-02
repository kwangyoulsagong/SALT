-- N5 DART 실적 동기화
select max(synced_at) as last_at, count(*)::float as total from dart_earnings_sync
