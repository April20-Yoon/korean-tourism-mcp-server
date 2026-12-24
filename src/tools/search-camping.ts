import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchCamping(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_camping',
    '전국 캠핑장(야영장) 정보를 검색합니다. 편의시설(화장실, 샤워실), 안전시설(소화기, 방화수), ' +
    '부대시설 정보 포함. 위치 기반 검색, 키워드 검색, 이미지 조회 지원. ' +
    '예: "강원도 캠핑장", "근처 글램핑"',
    {
      searchType: z.enum(['list', 'location', 'keyword', 'image']).describe(
        '검색 방식 (list: 전체목록, location: GPS 주변, keyword: 키워드, image: 특정 캠핑장 이미지)',
      ),
      keyword: z.string().optional().describe('캠핑장 이름에 들어가는 말. 지역으로 찾을 때는 location 방식을 쓸 것'),
      mapX: z.number().optional().describe('GPS 경도'),
      mapY: z.number().optional().describe('GPS 위도'),
      radius: z.number().optional().default(5000).describe('검색 반경 (미터)'),
      contentId: z.string().optional().describe('캠핑장 ID (image 조회 시)'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const endpointMap: Record<string, string> = {
          list: 'basedList', location: 'locationBasedList',
          keyword: 'searchList', image: 'imageList',
        };
        const apiParams: Record<string, unknown> = {
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
        };

        if (params.searchType === 'keyword') {
          apiParams.keyword = params.keyword;
        } else if (params.searchType === 'location') {
          apiParams.mapX = params.mapX;
          apiParams.mapY = params.mapY;
          apiParams.radius = params.radius;
        } else if (params.searchType === 'image') {
          apiParams.contentId = params.contentId;
        }

        const result = await client.request(SERVICES.CAMPING, endpointMap[params.searchType], toParams(apiParams));
        return toolResult(
          result,
          '이 조건으로 고캠핑에 등록된 캠핑장이 없습니다.',
        );
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
