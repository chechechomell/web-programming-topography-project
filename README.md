# 지형 등고선 기반 대화형 지역 탐색
### Topography & Regional Exploration Platform for Web Programming Project (ENGLISH README.md Version Below!)

* **작성자 :** 25101198 체 아담 하리스 빈 체 모하마드 슈크리
* **프로젝트 상태 :** 13주차 완료: 핵심 프런트엔드 GIS 기능 구현 완료, 14주차 SQLite 백엔드 구축 예정

## 프로젝트 개요
**지형 등고선 기반 대화형 지역 탐색**은 지형 고도 등고선을 시각화하고 지역 좌표를 탐색할 수 있도록 만든 양방향 한국어/영어 웹 기반 GIS(지리정보시스템) 애플리케이션입니다.

## 현재 구현 기능 (9~13주차)
* **지형 레이어 제어:**
  - **Leaflet.js**를 활용해 기본 OpenStreetMap 레이어 위에 `OpenTopoMap` 고도 및 등고선 오버레이를 결합했습니다.
  - 사이드바의 커스텀 토글 스위치로 레이어를 실시간으로 켜고 끌 수 있습니다(`addLayer` / `removeLayer`).
* **한국어 / 영어 다국어 지원:**
  - `data-i18n` 속성과 활성 버튼 상태 표시를 통해 한국어와 영어 UI를 즉시 전환할 수 있습니다.
* **좌표 및 실시간 표고 조회:**
  - 지도 어디든 클릭하면 원형 마커(`circleMarker`)가 표시되고, 포맷된 위도·경도와 함께 로딩 상태 피드백을 거친 비동기 표고(m) 조회 결과를 보여줍니다.
  - 정밀한 GIS 지점 선택을 위해 커스텀 `crosshair` 커서를 적용했습니다.
* **주요 지형 랜드마크 빠른 이동:**
  - 서울 주요 지형 랜드마크(북한산, 남산, 관악산, 아차산, 한강공원) 프리셋 버튼을 한 번 클릭해 `map.flyTo()` 카메라 이동, 지형 설명, 자동 표고 조회를 실행할 수 있습니다.
* **거리 및 고도차 측정 도구:**
  - 측정 모드를 켜면 여러 지점을 잇는 경로(`L.polyline`)를 그리고, 총 거리(`distanceTo()`, `m` 또는 `km`)와 시작점·끝점 간 고도 변화($\Delta$ Elevation)를 계산하며, 한 번의 클릭으로 경로를 지울 수 있습니다.
* **좌표 검색 및 시점 초기화:**
  - 범위 검증(`-90`~`90` 위도, `-180`~`180` 경도)이 포함된 위도·경도 직접 입력 이동과 서울 중심으로 부드럽게 돌아가는 초기화 버튼을 제공합니다.
* **모던 반응형 카드 UI:**
  - 시맨틱 HTML5(`<header>`, `<aside>`, `<main>`), CSS 변수(`:root`), CSS Flexbox를 사용해 데스크톱과 모바일 화면 모두에 깔끔하게 대응합니다.

## 기술 스택
- **프런트엔드 구조:** HTML5 (시맨틱 마크업)
- **스타일 및 레이아웃:** CSS3 (CSS 변수, Flexbox, Grid, 커스텀 토글 스위치, 미디어 쿼리)
- **GIS 및 지도 엔진:** JavaScript (ES6+), [Leaflet.js v1.9.4](https://leafletjs.com/)
- **지도 타일 제공자:** OpenStreetMap, OpenTopoMap 및 Open-Meteo Elevation API
- **예정 백엔드 (14주차):** 계정/로그인, 저장된 장소 및 랜드마크, 저장된 경로를 위한 Node.js + Express + SQLite (`bcryptjs`, `express-session`)

## 프로젝트 구조
```text
├── index.html          #메인 HTML 레이아웃 및 다국어 data-i18n 태그
├── styles/
│   └── style.css       #테마 변수, 카드 UI, 토글 스위치, 반응형 스타일
├── js/
│   ├── map.js          #Leaflet 지도 초기화, 타일 레이어, 클릭 마커 및 기능 로직
│   ├── main.js         #UI 이벤트 리스너 및 레이어 토글 상태 로직
│   └── lang.js         #한국어 / 영어 사전 및 언어 전환 로직
└── README.md           #프로젝트 문서 및 개발 로드맵
```

## 실행 방법
https://chechechomell.github.io/web-programming-topography-project/

## 개발 진행 현황 및 향후 계획

**[11.10 완료!] 9~10주차 : 기반 구성 및 핵심 지도 연동**
- 프로젝트 디렉터리 구조 설정, 서울 중심 Leaflet.js 지도 초기화, 기본 한국어/영어 번역 사전 구축.

**[11.16 완료!] 11주차 : UI/UX 개편 및 안정화**
- 시맨틱 HTML과 CSS 변수를 활용한 카드형 사이드바 레이아웃으로 개편.
- OpenTopoMap 등고선 레이어용 커스텀 토글 스위치 및 포맷된 좌표 배지 추가.
- CSS Flexbox #map 높이 축소 이슈 해결 및 Leaflet CDN 스크립트 로딩 수정.

**[11.24 완료!] 12주차 : 표고 조회 및 주요 지형 랜드마크**
- 실시간 표고 조회 : 지도 클릭 시 오픈 표고 API(Open-Meteo)를 통해 고도(m)를 비동기로 조회.
- 주요 지형 랜드마크 : 서울 주요 봉우리 및 지형 랜드마크(북한산, 남산, 관악산 등) 빠른 이동 프리셋(map.flyTo()) 추가.

**[12.01 완료!] 13주차 : 측정 도구 및 좌표 컨트롤**
- 거리 및 고도차 측정 도구 : 다중 지점 경로 그리기(L.polyline)와 총 거리(distanceTo()), 고도 증감 계산 기능 구현.
- 좌표 검색 및 시점 초기화 : 직접 좌표 입력 이동 및 서울 중심으로 돌아가는 원클릭 초기화 버튼 추가.

**[] 14주차 : Node.js + Express + SQLite 백엔드**
- 회원가입/로그인(users), 개인 장소 및 커스텀 랜드마크 저장(saved_places), 측정 경로/트립 저장(saved_trips) 구현.

# Topography & Regional Exploration Platform for Web Programming Project

* **Author / 작성자 :** 25101198 Che Adam Haris Bin Che Mohd Sukri
* **Project Status :** Week 13 Complete: Core Frontend GIS Features Complete, Week 14 SQLite Backend Planned

## Project Overview
**Topography & Regional Exploration Platform** is an interactive, bilingual (Korean/English) web-based GIS (Geographic Information System) application built to visualize topographic elevation contours and explore regional geographic coordinates.

## Current Features (Weeks 9-13)
* **Interactive Topographic Layer Control :**
  * Combines a base OpenStreetMap layer with an `OpenTopoMap` elevation and contour overlay using **Leaflet.js**.
  * Real-time layer toggling (`addLayer` / `removeLayer`) controlled via a custom pill-shaped toggle switch in the sidebar.
* **Bilingual Interface (Korean / English ) :**
  * Instant UI switching between Korean and English via `data-i18n` attributes and active button state indicators.
* **Click-to-Inspect Coordinates & Visual Feedback :**
  * Clicking anywhere on the map renders an interactive circular marker (`circleMarker`) and displays formatted Latitude and Longitude , and asynchronously fetch the real time elevation (m) with loading state.
  * Custom `crosshair` map cursor for precise GIS point selection.
* **Topographic Landmarks & Quick Jump :**
  * One-click preset buttons for Seoul terrain landmarks (Bukhansan, Namsan, Gwanaksan, Achasan, Hangang Park) with `map.flyTo()` camera transitions, terrain notes, and automatic elevation lookup.
* **Interactive Distance & Elevation Measurement Tool :**
  - Toggleable measurement mode that plots multi-point paths (`L.polyline`), sums total distance (`distanceTo()` in `m` or `km`), calculates elevation change ($\Delta$ Elevation) between start and end points, and supports one-click path clearing.
* **Coordinate Search & View Reset :**
  - Direct latitude/longitude input with range validation (`-90` to `90` lat, `-180` to `180` lng), `map.flyTo()` navigation, and a reset button to return smoothly to central Seoul.
* **Modern Responsive Card UI :**
  * Built with semantic HTML5 (`<header>`, `<aside>`, `<main>`), CSS Variables (`:root`), and CSS Flexbox, adapting cleanly across desktop and mobile viewports.

## Tech Stack
* **Frontend Structure:** HTML5 (Semantic Markup)
* **Styling & Layout:** CSS3 (CSS Variables, Flexbox, Grid, Custom Toggle Switches, Media Queries)
* **GIS & Mapping Engine:** JavaScript (ES6+), [Leaflet.js v1.9.4](https://leafletjs.com/)
* **Map Tile Providers:** OpenStreetMap, OpenTopoMap & Open-Meteo Elevation API
* **Planned Backend (Week 14):** Node.js + Express + SQLite (`bcryptjs`, `express-session`) for accounts/login, saved places & landmarks, and saved trips

## Project Structure
```text
├── index.html          #main HTML layout & bilingual data-i18n tags
├── styles/
│   └── style.css       #theme variables, card UI, toggle switches, responsive rules
├── js/
│   ├── map.js          #leaflet map initialization, tile layers, click markers
│   ├── main.js         #UI event listeners & layer toggle state logic
│   └── lang.js         #Korean / English dictionary & language switching logic
└── README.md           #Project documentation & development roadmap
```

## Website Address
https://chechechomell.github.io/web-programming-topography-project/

## Development Progress & Roadmap
**[DONE on 11.10!] Week 9-10 : Foundation & Core Map Integration**
- Set up project directory structure, Leaflet.js map initialization centered on Seoul, and base Korean/English translation dictionary.

**[DONE on 11.16!] Week 11 : UI/UX Overhaul & Stabilization**
- Redesigned the interface into a modern card-based sidebar layout with semantic HTML and CSS variables.
- Added custom toggle switches for the OpenTopoMap contour layer and formatted coordinate badges.
- Resolved CSS Flexbox #map height collapse issues and fixed Leaflet CDN script loading.

**[DONE on 11.24!] Week 12 : Elevation Lookup and Topographic Landmarks**
- Real Time Elevation Lookup : Fetch altitude (m) asynchronously via open elevation APIs (Open-Meteo) on map click.
- Topographic Landmarks : Add quick-jump presets (map.flyTo()) for major Seoul peaks and terrain landmarks (Bukhansan, Namsan, Gwanaksan, etc.)

**[DONE on 12.01!] Week 13 : Measurement Tool & Coordinate Controls!**
- Distance & Elevation Measurement Tool : Multi-point path drawing (L.polyline) with total distance (distanceTo()) and elevation gain/loss calculation.
- Coordinate Search & Reset View : Direct coordinate navigation input and a one-click reset button to return to central Seoul.

**[] Week 14 : Node.js + Express + SQLite Backend**
- Account registration/login (users), saving personal places and custom landmarks (saved_places), and saving measured routes/trips (saved_trips).