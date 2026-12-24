import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES, AREA_CODE_DESC, SIGUNGU_CODE_DESC } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

/** n달 전의 YYYYMM (한국 시간 기준) */
function monthsAgo(n: number): string {
  const now = new Date(Date.now() + 9 * 3600000);
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n, 1)).toISOString().slice(0, 7).replace('-', '');
}

export function registerFindRelated(server: McpServer, client: TourismApiClient) {
  server.tool(
    'find_related_attractions',
    '"A 관광지 방문 후 다음 목적지"를 알 수 있는 연관 관광지와, 지역 허브 관광지 TOP 100을 조회합니다. ' +
    'Tmap 내비 차량이동 데이터 기반, 월 단위. 지역은 시군구까지 지정해야 합니다. ' +
    '연관관광지는 전체/관광지/음식/숙박 유형별 최대 50위. ' +
    '예: "불국사 다음에 어디 갈까?", "전주시 중심 관광지 순위"',
    {
      type: z.enum(['related', 'hub']).describe(
        '조회 유형 (related: 연관관광지, hub: 지역 중심관광지 TOP 100)',
      ),
      searchMethod: z.enum(['area', 'keyword']).optional().default('area').describe(
        '검색 방식 (area: 지역코드, keyword: 관광지명). hub는 area만 지원.',
      ),
      areaCode: z.string().describe(AREA_CODE_DESC),
      signguCode: z.string().describe(SIGUNGU_CODE_DESC),
      baseYm: z.string().regex(/^\d{6}$/).optional().describe('기준 연월 (YYYYMM). 생략하면 자료가 있는 가장 최근 달'),
      keyword: z.string().optional().describe('관광지명 키워드 (related + keyword 방식)'),
      cat: z.enum(['all', 'attraction', 'food', 'accommodation']).optional().describe(
        '연관관광지 유형 필터 (related에서만 사용)',
      ),
      numOfRows: z.number().optional().default(20),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        let service: string;
        let endpoint: string;

        if (params.type === 'hub') {
          service = SERVICES.HUB;
          endpoint = 'areaBasedList1';
        } else {
          service = SERVICES.RELATED;
          endpoint = params.searchMethod === 'keyword' ? 'searchKeyword1' : 'areaBasedList1';
        }

        // 이번 달 자료는 아직 없으므로 지난달부터 거슬러 올라간다.
        const months = params.baseYm ? [params.baseYm] : [1, 2, 3].map(monthsAgo);
        for (const baseYm of months) {
          const result = await client.request(service, endpoint, toParams({
            baseYm,
            areaCd: params.areaCode,
            signguCd: params.signguCode,
            keyword: params.keyword,
            cat: params.cat === 'all' ? undefined : params.cat,
            numOfRows: params.numOfRows,
            pageNo: params.pageNo,
          }));
          if (result.items.length > 0) return toolResult({ baseYm, ...result });
        }
        return toolResult({
          items: [],
          message: `이 지역과 관광지의 연관·중심 관광지 자료가 없습니다 (조회한 달: ${months.join(', ')}). 지역코드가 맞는지, 관광지명이 정확한지 확인하세요.`,
        });
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
