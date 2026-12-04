---
id: F000-news-bookmark-slice
title: 루트 > 투자 > 뉴스 북마크 슬라이스
labels: [슬라이스, 루트]
created: 2026-12-03
---

## Summary

뉴스 기사를 저장해 두고 나중에 다시 보는 북마크를 화면까지 잇는 슬라이스를 정의한다.

서버에는 저장, 해제, 목록 API가 이미 있다. BFF가 화면용 경로를 열고, 화면이 기사 옆 저장 버튼과 저장한 기사 목록을 그린다.

---

## 범위

| 영역 | 내용 | 상태 |
|---|---|---|
| 서버 | 동시 저장이 500 이 되지 않게 고침 (SRV-REQ-008, BFF-REQ-148 스펙이 파일을 맡는다) | done |
| BFF | 저장 · 해제 · 목록 경로 (BFF-REQ-148) | done |
| 프론트 | 뉴스 줄 · 모달 저장 버튼, 저장한 뉴스 화면 `/investments/bookmarks` (FE-REQ-428) | done |

---

## Changelog

- **2026-12-04**: FE-REQ-428 done — 화면까지 이어져 슬라이스를 done 으로 옮겼다. 검증 `requirements/reports/checklists/F000-news-bookmark.md`
- **2026-12-03**: 머지 뒤 재기동한 서버에서 동시 저장을 다시 확인했다
- **2026-12-03**: 재확인에서 동시 저장 500 을 찾아 서버를 고쳤다. 관심 종목의 같은 모양은 `SRV-REQ-249`
- **2026-12-03**: 처음 작성. BFF-REQ-148 done, FE-REQ-428 남음
