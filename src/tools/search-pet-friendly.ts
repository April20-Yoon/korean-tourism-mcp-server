import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES, AREA_CODE_DESC, SIGUNGU_CODE_DESC, regionParams } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchPetFriendly(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_pet_friendly',
    '반려동물과 함께 갈 수 있는 관광지, 숙박, 음식점, 쇼핑시설을 검색합니다. ' +
    '동반 조건, 유의사항, 이용가능 시설 등 반려동물 특화 정보 제공. ' +
    '예: "강아지 데리고 갈 수 있는 제주도 카페", "반려동물 동반 가능 펜션"',
    {
      searchType: z.enum(['area', 'location', 'keyword', 'pet_detail']).describe(
        '검색 방식 (area/location/keyword: 검색, pet_detail: 반려동물 동반 상세정보)',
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
      contentId: z.string().optional().describe('콘텐츠 ID (pet_detail에서 필수)'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const endpointMap: Record<string, string> = {
          area: 'areaBasedList2', location: 'locationBasedList2',
          keyword: 'searchKeyword2', pet_detail: 'detailPetTour2',
        };
        const result = await client.request(SERVICES.PET, endpointMap[params.searchType], toParams({
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
          contentTypeId: params.searchType === 'pet_detail' ? undefined : params.contentTypeId,
          ...(params.searchType === 'area' ? regionParams(params.areaCode, params.sigunguCode) : {}),
          ...(params.searchType === 'location' ? { mapX: params.mapX, mapY: params.mapY, radius: params.radius } : {}),
          ...(params.searchType === 'keyword' ? { keyword: params.keyword } : {}),
          ...(params.searchType === 'pet_detail' ? { contentId: params.contentId } : {}),
        }));
        return toolResult(
          result,
          '이 조건으로 등록된 반려동물 동반 정보가 없습니다. 동반이 안 된다는 뜻은 아니니 시설에 확인해야 합니다.',
        );
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
