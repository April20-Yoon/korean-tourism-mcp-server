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
      keyword: z.string().optional().describe('채용제목, 회사명, 근무지 주소에 들어가는 말 (예: 호텔, 제주)'),
      contentId: z.string().optional().describe('채용공고 번호 (detail에서 필수. 목록의 empmnInfoNo 값)'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        if (params.searchType === 'detail') {
          if (!params.contentId) throw new Error('contentId에 채용공고 번호(목록의 empmnInfoNo)를 넣으세요.');
          return toolResult(await client.request(SERVICES.JOBS, 'empmnInfoDetail', toParams({ empmnInfoNo: params.contentId })));
        }
        const hint = '이 조건으로 관광인에 올라온 채용공고가 없습니다.';
        const words = (params.keyword ?? '').split(/\s+/).filter(Boolean);
        if (words.length === 0) {
          return toolResult(await client.request(SERVICES.JOBS, 'empmnInfoList', toParams({
            numOfRows: params.numOfRows, pageNo: params.pageNo,
          })), hint);
        }
        // 이 API는 검색어를 받지 않고 거절한다. 공고가 수십 건뿐이라 전부 받아 여기서 고른다.
        const all = await client.request(SERVICES.JOBS, 'empmnInfoList', toParams({ numOfRows: 1000, pageNo: 1 }));
        const found = (all.items as Array<Record<string, string>>).filter((r) => {
          const text = [r.empmnTtl, r.corpoNm, r.wrkpAdres].join(' ');
          return words.every((w) => text.includes(w));
        });
        const start = (params.pageNo - 1) * params.numOfRows;
        const items = found.slice(start, start + params.numOfRows);
        return toolResult({ items, totalCount: found.length, pageNo: params.pageNo, numOfRows: items.length }, hint);
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
