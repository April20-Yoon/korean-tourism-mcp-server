import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { TourismApiClient } from './api/client.js';

// Tool registrations
import { registerSearchAttractions } from './tools/search-attractions.js';
import { registerGetDetail } from './tools/get-detail.js';
import { registerSearchFestivals } from './tools/search-festivals.js';
import { registerSearchAccommodation } from './tools/search-accommodation.js';
import { registerSearchWellness } from './tools/search-wellness.js';
import { registerSearchMedical } from './tools/search-medical.js';
import { registerSearchPetFriendly } from './tools/search-pet-friendly.js';
import { registerSearchBarrierFree } from './tools/search-barrier-free.js';
import { registerSearchCamping } from './tools/search-camping.js';
import { registerGetAnalytics } from './tools/get-analytics.js';
import { registerGetVisitorStats } from './tools/get-visitor-stats.js';
import { registerPredictCongestion } from './tools/predict-congestion.js';
import { registerFindRelated } from './tools/find-related.js';
import { registerGetPhotos } from './tools/get-photos.js';
import { registerGetAudioGuide } from './tools/get-audio-guide.js';
import { registerGetTrails } from './tools/get-trails.js';
import { registerSearchJobs } from './tools/search-jobs.js';
import { registerGetRegionCodes } from './tools/get-region-codes.js';

const server = new McpServer(
  {
    name: 'korean-tourism',
    version: '1.2.0',
  },
  {
    instructions:
      '한국관광공사 OpenAPI를 통해 국내 관광정보를 조회하는 MCP 서버입니다. ' +
      '지역은 모든 도구에서 같은 법정동 코드로 지정합니다. 시군구코드를 모르면 get_region_codes로 먼저 찾으세요. ' +
      '결과에 noData가 있으면 "자료 없음"이라고 답하세요. 값이 빈칸인 항목은 "정보 없음"입니다. 어느 쪽도 추측으로 채우지 마세요. ' +
      '18개 도구를 제공합니다: ' +
      '(1) 관광지 검색 - 지역/위치/키워드로 관광지, 문화시설, 음식점, 숙박 등 검색 (9개 언어) ' +
      '(2) 상세정보 - 특정 관광지의 기본정보, 소개, 편의시설, 이미지 조회 ' +
      '(3) 축제/행사 - 기간별 축제, 공연, 행사 검색 ' +
      '(4) 숙박 - 숙박시설 전용 검색 ' +
      '(5) 웰니스 - 온천, 한방, 힐링 등 웰니스 관광지 (테마 필터) ' +
      '(6) 의료관광 - 외국인 의료관광 시설 ' +
      '(7) 반려동물 - 반려동물 동반 가능 장소 (동반조건, 유의사항) ' +
      '(8) 무장애 - 배리어프리 관광지 (휠체어, 엘리베이터, 점자블록) ' +
      '(9) 캠핑 - 캠핑장 시설/안전 정보 ' +
      '(10) 관광수요분석 - SNS언급량, 소비액, 체류강도, 연령별, 외국인 다양성 등 빅데이터 ' +
      '(11) 방문자통계 - 지자체별 일별 방문자수 (내/외국인) ' +
      '(12) 혼잡도예측 - 향후 30일 관광지 혼잡도 (0~100) ' +
      '(13) 연관관광지 - "A 다음에 어디?" 연계방문 패턴 + 허브 관광지 TOP 100 ' +
      '(14) 관광사진 - 10만장 무료 사진 + 공모전 수상작 ' +
      '(15) 오디오가이드 - 관광지 역사/문화 음성 해설 (한/영/중/일) ' +
      '(16) 걷기코스 - 코리아둘레길 284코스 GPX ' +
      '(17) 채용정보 - 관광분야 채용공고 ' +
      '(18) 지역코드 - 시군구 이름으로 코드 찾기',
  },
);

const apiKey = process.env.VISITKOREA_API_KEY ?? '';
const client = new TourismApiClient(apiKey);

// Register all tools
registerSearchAttractions(server, client);
registerGetDetail(server, client);
registerSearchFestivals(server, client);
registerSearchAccommodation(server, client);
registerSearchWellness(server, client);
registerSearchMedical(server, client);
registerSearchPetFriendly(server, client);
registerSearchBarrierFree(server, client);
registerSearchCamping(server, client);
registerGetAnalytics(server, client);
registerGetVisitorStats(server, client);
registerPredictCongestion(server, client);
registerFindRelated(server, client);
registerGetPhotos(server, client);
registerGetAudioGuide(server, client);
registerGetTrails(server, client);
registerSearchJobs(server, client);
registerGetRegionCodes(server, client);

// Start server
const transport = new StdioServerTransport();
await server.connect(transport);
console.error('visitkorea-mcp server started');
