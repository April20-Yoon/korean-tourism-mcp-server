import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchJobs(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_tourism_jobs',
    '관광 산업 분야(호텔, 여행사, 항공사 등) 채용정보를 검색합니다. ' +
    '채용제목, 모집직종, 직무내용, 근무지역, 우대조건, 마감일 등 제공. ' +
    '예: "제주 호텔 채용", "여행사 구인", "관광 분야 일자리"',
    {
      searchType: z.enum(['list', 'detail']).describe(
        '조회 유형 (list: 채용공고 목록, detail: 특정 공고 상세)',
      ),
      keyword: z.string().optional().describe('검색 키워드'),
      contentId: z.string().optional().describe('채용공고 ID (detail에서 필수)'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const endpoint = params.searchType === 'detail' ? 'empmnInfoDetail' : 'empmnInfoList';
        const result = await client.request(SERVICES.JOBS, endpoint, toParams({
          keyword: params.keyword,
          contentId: params.contentId,
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
        }));
        return toolResult(result);
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
