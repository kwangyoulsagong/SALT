-- KRX 달력 — 앞뒤 60일
select date::text as d, is_open from market_holidays where market = 'KRX' and date between current_date - 60 and current_date + 30
