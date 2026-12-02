-- N3 AI 본문(매체 RSS) — timestamptz 열
select max(fetched_at) as last_at from news_ai_body where via <> 'dart' and status = 'ok'
