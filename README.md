# 한국관광공사 관광정보 MCP

한국관광공사 OpenAPI를 Claude 데스크톱 앱에서 쓰게 해 주는 확장 프로그램입니다.

**설치:** [Releases](https://github.com/April20-Yoon/korean-tourism-mcp-server/releases/latest)에서 압축 파일을 내려받아 풀고, 안에 있는 `설치 안내.html`을 따라 하세요.
각자 자기 data.go.kr 인증키를 씁니다. Node.js는 필요 없습니다.

원작은 [AngryCatKR96/korean-tourism-mcp-server](https://github.com/AngryCatKR96/korean-tourism-mcp-server)이며, 원작의 `package.json`에 표시된 라이선스는 MIT입니다.

## 원작에서 바뀐 점

- 지역 검색이 옛 지역코드 대신 법정동 코드를 씁니다. 옛 코드는 자료 대부분에서 비어 있어 결과가 거의 빠졌습니다.
- 방문자 통계가 지정한 지역만, 기간 전체를 돌려줍니다 (최대 92일).
- 연관 관광지와 중심 관광지 조회에 빠져 있던 필수 값(기준 연월)을 넣었습니다.
- 관광지 상세의 기본정보와 이미지 조회 오류를 고쳤습니다.
- API 오류를 "결과 0건"으로 보여 주던 문제를 고치고, 신청할 API의 주소를 알려 줍니다.
- 결과가 비면 "자료 없음"이라고 알려 줍니다. 빈 결과를 "0명"이나 "한산함"으로 오해하지 않게 하기 위해서입니다.
- 채용정보의 검색어와 상세 조회 오류를 고쳤습니다.
- 시군구코드를 찾는 `get_region_codes`를 더하고, 포털에 없는 생태관광 API는 뺐습니다.

## 만들기와 시험

Node.js가 필요합니다. 설치 파일을 쓰는 사람에게는 필요 없습니다.

```
npm install
npm run build     # release/ 에 korean-tourism.mcpb 생성
npm test          # 환경변수 VISITKOREA_API_KEY 필요. 실제 API를 호출합니다.
```

새 버전을 낼 때는 `package.json`과 `extension/manifest.json`의 `version`을 함께 올립니다.
인증키는 저장소에 넣지 마세요.

나눠 주는 압축 파일에는 `release/korean-tourism.mcpb`, `guide/설치 안내.html`, 그리고 `build/extension`을 복사한 `예비 설치 폴더`를 함께 넣습니다.
예비 설치 폴더는 앱에서 .mcpb 설치 창이 그냥 닫힐 때 씁니다 ([mcpb 이슈 281](https://github.com/modelcontextprotocol/mcpb/issues/281)).
