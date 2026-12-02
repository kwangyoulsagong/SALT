-- K6 지수 · 업종 일별(평일 16:05)
select max(updated_at) at time zone 'UTC' as last_at, max(trade_date)::text as last_day from kr_sector_index_daily
