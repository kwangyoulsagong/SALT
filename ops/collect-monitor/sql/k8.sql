-- K8 국내 오늘 일봉 — 대표 종목(삼성전자) 최신 1d 날짜. 기한은 목록(due)
select max(timestamp) at time zone 'UTC' as last_at, to_char(max(timestamp) + interval '9 hours', 'YYYY-MM-DD') as last_day
  from price_history where symbol = '005930' and timeframe = '1d'
