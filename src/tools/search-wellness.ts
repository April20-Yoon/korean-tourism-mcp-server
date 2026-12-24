import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES, AREA_CODE_DESC, regionParams } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchWellness(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_wellness',
    '웰니스 관광지를 검색합니다. 온천/사우나/스파, 찜질방, 한방체험, 힐링명상, 뷰티스파, 자연치유 등 ' +
    '테마별 필터링 가능. 지역, GPS 위치, 키워드 검색 지원. 9개 언어.',
    {
      searchType: z.enum(['area', 'location', 'keyword']).describe('검색 방식'),
      keyword: z.string().optional().describe('검색 키워드'),
      areaCode: z.string().optional().describe(AREA_CODE_DESC),
      mapX: z.number().optional().describe('GPS 경도'),
      mapY: z.number().optional().describe('GPS 위도'),
      radius: z.number().optional().default(5000).describe('검색 반경 (미터)'),
      wellnessThemeCode: z.enum([
        'EX050100', 'EX050200', 'EX050300', 'EX050400', 'EX050500', 'EX050600', 'EX050700',
      ]).optional().describe(
        '웰니스 테마 (EX050100:온천/사우나/스파, EX050200:찜질방, EX050300:한방체험, ' +
        'EX050400:힐링명상, EX050500:뷰티스파, EX050600:기타웰니스, EX050700:자연치유)',
      ),
      language: z.enum(['KOR', 'ENG', 'JPN', 'CHS', 'CHT', 'GER', 'FRE', 'SPN', 'RUS']).optional().default('KOR'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const endpointMap: Record<string, string> = {
          area: 'areaBasedList', location: 'locationBasedList', keyword: 'searchKeyword',
        };
        const apiParams: Record<string, unknown> = {
          langDivCd: params.language,
          wellnessThemaCd: params.wellnessThemeCode,
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
        };

        if (params.searchType === 'area') {
          Object.assign(apiParams, regionParams(params.areaCode));
        } else if (params.searchType === 'location') {
          apiParams.mapX = params.mapX;
          apiParams.mapY = params.mapY;
          apiParams.radius = params.radius;
        } else if (params.searchType === 'keyword') {
          apiParams.keyword = params.keyword;
        }

        const result = await client.request(SERVICES.WELLNESS, endpointMap[params.searchType], toParams(apiParams));
        return toolResult(result);
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
