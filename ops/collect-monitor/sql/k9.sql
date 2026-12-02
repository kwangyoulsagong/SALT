-- K9 투자자 동향(개장일 18:40 · 21:40)
select max(collected_at) at time zone 'UTC' as last_at, max(trade_date)::text as last_day from kr_stock_investor_flows
