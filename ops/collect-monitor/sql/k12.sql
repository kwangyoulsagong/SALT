-- K12 KRX 달력(평일 09:10)
select max(synced_at) at time zone 'UTC' as last_at,
       (select max(date) from market_holidays where market = 'KRX')::text as last_day,
       '표 끝 ' || (select max(date) from market_holidays where market = 'KRX') as detail
  from market_holidays where market = 'KRX'
