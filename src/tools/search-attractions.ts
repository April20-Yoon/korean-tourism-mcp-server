import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { LANG_SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchAttractions(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_attractions',
    '국내 관광지를 검색합니다. 지역(시/도), GPS 위치(좌표+반경), 키워드 3가지 방식 지원. ' +
    '관광지, 문화시설, 축제, 숙박, 음식점, 쇼핑, 레포츠 등 유형별 필터링 가능. 9개 언어 지원. ' +
    '예: "서울 관광지", "내 주변 음식점", "경복궁 검색"',
    {
      searchType: z.enum(['area', 'location', 'keyword']).describe(
        '검색 방식 (area: 지역코드로 검색, location: GPS좌표로 주변 검색, keyword: 키워드 검색)',
      ),
      keyword: z.string().optional().describe('검색 키워드 (keyword 방식에서 필수)'),
      areaCode: z.string().optional().describe(
        '지역코드 (1:서울, 2:인천, 3:대전, 4:대구, 5:광주, 6:부산, 7:울산, 8:세종, ' +
        '31:경기, 32:강원, 33:충북, 34:충남, 35:경북, 36:경남, 37:전북, 38:전남, 39:제주)',
      ),
      sigunguCode: z.string().optional().describe('시군구코드 (areaCode 필수)'),
      mapX: z.number().optional().describe('GPS 경도 (WGS84, location 방식에서 필수)'),
      mapY: z.number().optional().describe('GPS 위도 (WGS84, location 방식에서 필수)'),
      radius: z.number().optional().default(5000).describe('검색 반경 (미터, 최대 20000, 기본 5000)'),
      contentTypeId: z.string().optional().describe(
        '관광타입 필터 (12:관광지, 14:문화시설, 15:축제공연행사, 25:여행코스, 28:레포츠, 32:숙박, 38:쇼핑, 39:음식점)',
      ),
      language: z.enum(['KOR', 'ENG', 'JPN', 'CHS', 'CHT', 'GER', 'FRE', 'SPN', 'RUS']).optional().default('KOR').describe('응답 언어'),
      numOfRows: z.number().optional().default(10).describe('한 페이지 결과 수 (최대 50)'),
      pageNo: z.number().optional().default(1).describe('페이지 번호'),
      arrange: z.enum(['A', 'C', 'D', 'O', 'Q', 'R']).optional().describe(
        '정렬 (A:제목순, C:수정일순, D:생성일순, O:제목순+이미지, Q:수정일순+이미지, R:생성일순+이미지)',
      ),
    },
    async (params) => {
      try {
        const service = LANG_SERVICES[params.language ?? 'KOR'] ?? 'KorService1';
        const endpointMap: Record<string, string> = {
          area: 'areaBasedList2',
          location: 'locationBasedList2',
          keyword: 'searchKeyword2',
        };
        const endpoint = endpointMap[params.searchType];

        // 검색 방식에 따라 필요한 파라미터만 전달
        const apiParams: Record<string, unknown> = {
          contentTypeId: params.contentTypeId,
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
          arrange: params.arrange,
        };

        if (params.searchType === 'area') {
          apiParams.areaCode = params.areaCode;
          apiParams.sigunguCode = params.sigunguCode;
        } else if (params.searchType === 'location') {
          apiParams.mapX = params.mapX;
          apiParams.mapY = params.mapY;
          apiParams.radius = params.radius;
        } else if (params.searchType === 'keyword') {
          apiParams.keyword = params.keyword;
        }

        const result = await client.request(service, endpoint, toParams(apiParams));

        return toolResult(result);
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
