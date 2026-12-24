import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES, AREA_CODE_DESC, SIGUNGU_CODE_DESC, regionParams } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchBarrierFree(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_barrier_free',
    '무장애(배리어프리) 관광지를 검색합니다. 장애인, 고령자, 영유아가족 대상. ' +
    '휠체어 접근성, 엘리베이터, 장애인 화장실, 점자블록 등 접근성 정보 제공. 약 6만 건. ' +
    '예: "휠체어 가능한 서울 관광지", "장애인 편의시설 있는 숙소"',
    {
      searchType: z.enum(['area', 'location', 'keyword', 'accessibility_detail']).describe(
        '검색 방식 (area/location/keyword: 검색, accessibility_detail: 무장애 상세정보)',
      ),
      keyword: z.string().optional().describe('검색 키워드'),
      areaCode: z.string().optional().describe(AREA_CODE_DESC),
      sigunguCode: z.string().optional().describe(SIGUNGU_CODE_DESC),
      mapX: z.number().optional().describe('GPS 경도'),
      mapY: z.number().optional().describe('GPS 위도'),
      radius: z.number().optional().default(5000).describe('검색 반경 (미터)'),
      contentTypeId: z.string().optional().describe(
        '관광타입 (12:관광지, 14:문화시설, 15:축제, 28:레포츠, 32:숙박, 38:쇼핑, 39:음식점)',
      ),
      contentId: z.string().optional().describe('콘텐츠 ID (accessibility_detail에서 필수)'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const endpointMap: Record<string, string> = {
          area: 'areaBasedList2', location: 'locationBasedList2',
          keyword: 'searchKeyword2', accessibility_detail: 'detailWithTour2',
        };
        const result = await client.request(SERVICES.BARRIER_FREE, endpointMap[params.searchType], toParams({
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
          contentTypeId: params.searchType === 'accessibility_detail' ? undefined : params.contentTypeId,
          ...(params.searchType === 'area' ? regionParams(params.areaCode, params.sigunguCode) : {}),
          ...(params.searchType === 'location' ? { mapX: params.mapX, mapY: params.mapY, radius: params.radius } : {}),
          ...(params.searchType === 'keyword' ? { keyword: params.keyword } : {}),
          ...(params.searchType === 'accessibility_detail' ? { contentId: params.contentId } : {}),
        }));
        return toolResult(
          result,
          '이 조건으로 등록된 무장애 정보가 없습니다. 이용할 수 없다는 뜻은 아니니 시설에 확인해야 합니다.',
        );
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
