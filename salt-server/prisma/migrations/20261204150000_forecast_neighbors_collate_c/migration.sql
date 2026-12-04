-- FC-REQ-063 · DB-REQ-136 (2026-12-04) — f_agent_neighbors · f_neighbors 의 묶음 정렬을 바이트 순서(COLLATE "C")로. 시그니처 · 열 · 결과 같음.
-- 실 DB 성능 시험 둘이 다시 넘었다(`test_neighbors_asof_and_p95` 3홉 p95 224ms · `test_neighbors_on_hub_assets_stay_fast` 일반 이웃 삼성전자 241ms > 200ms).
-- 원인(EXPLAIN ANALYZE, 3홉 국내 종목 하나 283ms): 걷기 · 펼치기는 30ms, 나머지는 "점마다 하나 고르기"(DISTINCT ON) 정렬 둘 —
-- 이 DB 정렬 규칙(en_US.UTF-8)의 문자열 비교가 macOS 에서 느리다(같은 3만 줄 정렬 130ms · COLLATE "C" 7ms).
-- 고침: DISTINCT ON 의 묶음 키(entity)만 COLLATE "C". 묶음은 같은 값끼리 모으는 일이라 결과 집합이 같고, 같은 점 안의 고르기
-- (predicate · prev 순서)는 기존 정렬 규칙 그대로라 고르는 줄도 같다. 출력 줄 순서만 바뀐다 — 서버 읽기는 자기 ORDER BY 로 읽는다.
-- 결과 대조: 시작점 218(국내 · 코인 200 · 허브 5 · 시장 · 문서 · 사건) × 깊이 0~3 × as-of 둘 × 함수 둘 = 3,488회 diff 0(FC-REQ-063 체크리스트).
-- 되돌리기 = 앞 마이그레이션(20261202170000) 본문으로 CREATE OR REPLACE. 표 · 인덱스 변경 0.

CREATE OR REPLACE FUNCTION forecast.f_agent_neighbors(start_id text, depth integer, as_of timestamptz)
RETURNS TABLE (entity text, kind text, name text, hop integer, via_predicate text, via_entity text,
               source_kind text, available_at timestamptz, shared_documents integer)
LANGUAGE sql STABLE AS $$
  -- 간선 거르기는 관계 표를 바로 읽는 자리마다 같은 조건(CTE 로 모으면 인덱스를 못 타 3홉이 3.6초 — 2026-11-18 실측)
  -- 걸음은 마지막 홉 **앞까지만**(walk) — 마지막 홉은 "어디서 왔나"를 펼치는 자리(step)가 한 번에 낸다. 둘 다 같은 점에서 같은 관계를
  -- 읽으므로 걸음이 마지막 홉까지 가면 같은 읽기를 두 번 했다. 점 집합(first)은 걸음 ∪ 펼침의 최소 홉이다(앞 마이그레이션 20261202170000)
  WITH RECURSIVE gate AS (
    SELECT forecast.f_agent_mentions_ok(split_part(start_id, ':', 2), as_of) AS ok
  ), walk(entity, hop) AS (
    SELECT start_id, 0
    UNION
    SELECT nxt.e, w.hop + 1
    FROM walk w
    CROSS JOIN gate g
    CROSS JOIN LATERAL (
      SELECT r.object AS e FROM forecast.relation r
      WHERE r.subject = w.entity AND r.available_at <= as_of AND r.valid_from <= as_of AND (r.valid_to IS NULL OR r.valid_to > as_of)
        AND (r.predicate <> 'mentions' OR (g.ok AND r.confidence >= 0.5 AND r.available_at > as_of - interval '30 days'))
      UNION
      SELECT r.subject FROM forecast.relation r
      WHERE r.object = w.entity AND r.available_at <= as_of AND r.valid_from <= as_of AND (r.valid_to IS NULL OR r.valid_to > as_of)
        AND (r.predicate <> 'mentions' OR (g.ok AND r.confidence >= 0.5 AND r.available_at > as_of - interval '30 days'))
    ) nxt
    WHERE w.hop < LEAST(depth, 3) - 1 AND (w.hop = 0 OR w.entity NOT LIKE 'asset:market:%')
  ), inner_first AS (
    SELECT DISTINCT ON (entity COLLATE "C") entity, hop FROM walk ORDER BY entity COLLATE "C", hop
  ), step AS MATERIALIZED (
    -- 어디서 왔나(관계 하나) — **앞 홉 점에서** 펼친다. 뒤 홉 점에서 펼치면 언급 수만 건인 종목(SK하이닉스 3만)마다 관계 전부를
    -- 훑어 허브 종목 2홉이 0.9초였다(2026-11-18 실측). 앞 홉 점은 문서 · 업종 · 회사라 관계가 적다.
    -- 펼친 줄을 **먼저 모으고** 아래에서 점 집합과 한 번 맞춘다 — 펼치는 자리 안에서 맞추면 앞 홉 점마다 점 집합 전부를 다시 훑어
    -- (점 수²) 언급이 쌓이며 비트코인 2홉이 0.3초가 됐다(2026-12-02 실측 — 앞 마이그레이션 20261202170000)
    SELECT c.entity, p.hop + 1 AS hop, c.predicate, p.entity AS prev, c.source_kind, c.available_at
    FROM inner_first p
    CROSS JOIN gate g
    CROSS JOIN LATERAL (
      SELECT x.object AS entity, x.predicate, x.source_kind, x.available_at FROM forecast.relation x
      WHERE x.subject = p.entity AND x.available_at <= as_of AND x.valid_from <= as_of AND (x.valid_to IS NULL OR x.valid_to > as_of)
        AND (x.predicate <> 'mentions' OR (g.ok AND x.confidence >= 0.5 AND x.available_at > as_of - interval '30 days'))
      UNION ALL
      SELECT x.subject, x.predicate, x.source_kind, x.available_at FROM forecast.relation x
      WHERE x.object = p.entity AND x.available_at <= as_of AND x.valid_from <= as_of AND (x.valid_to IS NULL OR x.valid_to > as_of)
        AND (x.predicate <> 'mentions' OR (g.ok AND x.confidence >= 0.5 AND x.available_at > as_of - interval '30 days'))
    ) c
    WHERE p.hop < LEAST(depth, 3) AND (p.hop = 0 OR p.entity NOT LIKE 'asset:market:%')
  ), first AS (
    SELECT DISTINCT ON (entity COLLATE "C") entity, hop
    FROM (SELECT entity, hop FROM inner_first UNION ALL SELECT entity, hop FROM step) u
    ORDER BY entity COLLATE "C", hop
  ), via AS (
    SELECT DISTINCT ON (s.entity COLLATE "C") s.entity, s.hop, s.predicate, s.prev, s.source_kind, s.available_at
    FROM step s
    JOIN first f ON f.entity = s.entity AND f.hop = s.hop
    ORDER BY s.entity COLLATE "C", s.predicate, s.prev
  ), shared AS (
    -- 같이 언급 — 시작 종목을 언급한 문서가 언급한 다른 종목(문서 수). 관문 미달이면 0
    SELECT b.object AS entity, count(DISTINCT a.subject)::int AS n
    FROM gate g
    JOIN forecast.relation a ON g.ok AND a.object = start_id AND a.predicate = 'mentions' AND a.confidence >= 0.5
      AND a.available_at <= as_of AND a.available_at > as_of - interval '30 days'
    JOIN forecast.relation b ON b.subject = a.subject AND b.predicate = 'mentions' AND b.object <> start_id
      AND b.confidence >= 0.5 AND b.available_at <= as_of
    GROUP BY b.object
  )
  SELECT v.entity, e.kind, e.canonical_name, v.hop, v.predicate, v.prev, v.source_kind, v.available_at, coalesce(s.n, 0)
  FROM via v
  JOIN forecast.entity e ON e.id = v.entity
  LEFT JOIN shared s ON s.entity = v.entity
  WHERE e.kind NOT IN ('document', 'event') AND e.merged_into IS NULL
$$;

CREATE OR REPLACE FUNCTION forecast.f_neighbors(start_id text, depth integer, as_of timestamptz)
RETURNS TABLE (entity text, hop integer, via_predicate text, via_entity text) LANGUAGE sql STABLE AS $$
  -- 걸음은 마지막 홉 **앞까지만**(walk) — 마지막 홉은 "어디서 왔나"를 펼치는 자리(step)가 한 번에 낸다. 둘 다 같은 점에서 같은 관계를
  -- 읽으므로 걸음이 마지막 홉까지 가면 같은 읽기를 두 번 했다. 점 집합(first)은 걸음 ∪ 펼침의 최소 홉이다
  -- (마지막 홉 점은 앞 홉 점을 펼친 것 — 걸음이 내던 것과 같은 집합. 앞 마이그레이션 20261202170000)
  WITH RECURSIVE walk(entity, hop) AS (
    SELECT start_id, 0
    UNION
    SELECT nxt.e, w.hop + 1
    FROM walk w
    CROSS JOIN LATERAL (
      SELECT r.object AS e FROM forecast.relation r
      WHERE r.subject = w.entity AND r.available_at <= as_of AND r.valid_from <= as_of AND (r.valid_to IS NULL OR r.valid_to > as_of)
      UNION
      SELECT r.subject FROM forecast.relation r
      WHERE r.object = w.entity AND r.available_at <= as_of AND r.valid_from <= as_of AND (r.valid_to IS NULL OR r.valid_to > as_of)
    ) nxt
    WHERE w.hop < LEAST(depth, CASE WHEN start_id LIKE 'asset:market:%' THEN 1 ELSE 3 END) - 1
      AND (w.hop = 0 OR w.entity NOT LIKE 'asset:market:%')
  ), inner_first AS (
    SELECT DISTINCT ON (entity COLLATE "C") entity, hop FROM walk ORDER BY entity COLLATE "C", hop
  ), step AS MATERIALIZED (
    -- 펼친 줄을 먼저 모으고 점 집합과 한 번 맞춘다 — 펼치는 자리 안에서 맞추면 앞 홉 점마다 점 집합 전부를 다시 훑는다(점 수²)
    SELECT c.entity, p.hop + 1 AS hop, c.predicate, p.entity AS prev
    FROM inner_first p
    CROSS JOIN LATERAL (
      SELECT x.object AS entity, x.predicate FROM forecast.relation x
      WHERE x.subject = p.entity AND x.available_at <= as_of AND x.valid_from <= as_of AND (x.valid_to IS NULL OR x.valid_to > as_of)
      UNION ALL
      SELECT x.subject, x.predicate FROM forecast.relation x
      WHERE x.object = p.entity AND x.available_at <= as_of AND x.valid_from <= as_of AND (x.valid_to IS NULL OR x.valid_to > as_of)
    ) c
    WHERE p.hop < LEAST(depth, CASE WHEN start_id LIKE 'asset:market:%' THEN 1 ELSE 3 END)
      AND (p.hop = 0 OR p.entity NOT LIKE 'asset:market:%')
  ), first AS (
    SELECT DISTINCT ON (entity COLLATE "C") entity, hop
    FROM (SELECT entity, hop FROM inner_first UNION ALL SELECT entity, hop FROM step) u
    ORDER BY entity COLLATE "C", hop
  )
  SELECT DISTINCT ON (s.entity COLLATE "C") s.entity, s.hop, s.predicate, s.prev
  FROM step s
  JOIN first f ON f.entity = s.entity AND f.hop = s.hop
  ORDER BY s.entity COLLATE "C", s.predicate, s.prev
$$;
