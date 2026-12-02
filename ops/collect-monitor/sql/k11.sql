-- K11 국내 마스터(매일 07:30)
select max(synced_at) at time zone 'UTC' as last_at from kr_stock_master
