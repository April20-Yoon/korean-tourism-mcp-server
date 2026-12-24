import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { LANG_SERVICES, AREA_CODE_DESC, SIGUNGU_CODE_DESC, regionParams } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchAccommodation(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_accommodation',
    '숙박시설을 검색합니다. 지역별 호텔, 펜션, 게스트하우스 등을 조회할 수 있습니다. ' +
    '예: "강릉 숙소", "제주도 호텔"',
    {
      areaCode: z.string().optional().describe(AREA_CODE_DESC),
      sigunguCode: z.string().optional().describe(SIGUNGU_CODE_DESC),
      language: z.enum(['KOR', 'ENG', 'JPN', 'CHS', 'CHT', 'GER', 'FRE', 'SPN', 'RUS']).optional().default('KOR'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
      arrange: z.enum(['A', 'C', 'D', 'O', 'Q', 'R']).optional(),
    },
    async (params) => {
      try {
        const service = LANG_SERVICES[params.language ?? 'KOR'] ?? 'KorService1';
        const result = await client.request(service, 'searchStay2', toParams({
          ...regionParams(params.areaCode, params.sigunguCode),
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
          arrange: params.arrange,
        }));
        return toolResult(
          result,
          '이 조건으로 한국관광공사에 등록된 숙박시설이 없습니다. 등록되지 않은 숙소가 있을 수 있습니다.',
        );
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
