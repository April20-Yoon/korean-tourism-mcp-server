import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES, AREA_CODE_DESC, regionParams } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchMedical(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_medical_tourism',
    '외국인 대상 의료관광 시설(성형, 건강검진, 치과 등)을 검색합니다. ' +
    '지역, GPS 위치, 키워드 검색 지원. 특정 시설의 의료 상세정보도 조회 가능. 4개 언어(영/일/중/러).',
    {
      searchType: z.enum(['area', 'location', 'keyword', 'medical_detail']).describe(
        '검색 방식 (area/location/keyword: 검색, medical_detail: 특정 시설 의료정보 조회)',
      ),
      keyword: z.string().optional().describe('검색 키워드'),
      areaCode: z.string().optional().describe(AREA_CODE_DESC),
      mapX: z.number().optional().describe('GPS 경도'),
      mapY: z.number().optional().describe('GPS 위도'),
      radius: z.number().optional().default(5000).describe('검색 반경 (미터)'),
      contentId: z.string().optional().describe('콘텐츠 ID (medical_detail에서 필수)'),
      language: z.enum(['ENG', 'JPN', 'CHS', 'RUS']).optional().default('ENG').describe('응답 언어'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const endpointMap: Record<string, string> = {
          area: 'areaBasedList', location: 'locationBasedList',
          keyword: 'searchKeyword', medical_detail: 'detailMdclTursm',
        };
        const apiParams: Record<string, unknown> = {
          langDivCd: params.language,
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
        };

        if (params.searchType === 'medical_detail') {
          apiParams.contentId = params.contentId;
        } else if (params.searchType === 'area') {
          Object.assign(apiParams, regionParams(params.areaCode));
        } else if (params.searchType === 'location') {
          apiParams.mapX = params.mapX;
          apiParams.mapY = params.mapY;
          apiParams.radius = params.radius;
        } else if (params.searchType === 'keyword') {
          apiParams.keyword = params.keyword;
        }

        const result = await client.request(SERVICES.MEDICAL, endpointMap[params.searchType], toParams(apiParams));
        return toolResult(result);
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
