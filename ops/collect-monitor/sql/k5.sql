-- K5 업종 지수(장중 30분마다)
select max(updated_at) at time zone 'UTC' as last_at from kr_sector_index_quote
