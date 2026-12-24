import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { LANG_SERVICES, AREA_CODE_DESC, SIGUNGU_CODE_DESC, regionParams } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchFestivals(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_festivals',
    '축제, 공연, 행사를 기간별로 검색합니다. 시작일~종료일 범위와 지역으로 필터링 가능. ' +
    '예: "4월 서울 축제", "이번 주말 행사"',
    {
      eventStartDate: z.string().optional().describe('행사 시작일 (형식: YYYYMMDD)'),
      eventEndDate: z.string().optional().describe('행사 종료일 (형식: YYYYMMDD)'),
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
        const result = await client.request(service, 'searchFestival2', toParams({
          eventStartDate: params.eventStartDate,
          eventEndDate: params.eventEndDate,
          ...regionParams(params.areaCode, params.sigunguCode),
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
          arrange: params.arrange,
        }));
        return toolResult(
          result,
          '이 기간과 지역으로 한국관광공사에 등록된 축제나 행사가 없습니다. 아직 일정이 등록되지 않았을 수 있습니다.',
        );
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
