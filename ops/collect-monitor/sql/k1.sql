-- K1 국내 현재가
select max(price_updated_at) at time zone 'UTC' as last_at, count(*)::float as total from kr_stock_quotes
