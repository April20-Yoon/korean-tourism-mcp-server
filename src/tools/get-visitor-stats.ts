import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerGetVisitorStats(server: McpServer, client: TourismApiClient) {
  server.tool(
    'get_visitor_statistics',
    '광역/기초 지자체별 일별 방문자수 통계를 조회합니다. KT(내국인)+SKT(외국인) 이동통신 데이터 기반. ' +
    '내국인/외국인 구분. 시/도 단위(광역) 또는 시/군/구 단위(기초) 선택. ' +
    '예: "제주도 지난달 방문자수", "서울 외국인 방문 통계"',
    {
      level: z.enum(['metro', 'local']).describe('조회 단위 (metro: 광역 시/도, local: 기초 시/군/구)'),
      areaCode: z.string().describe('지역코드'),
      signguCode: z.string().optional().describe('시군구코드 (local에서 사용)'),
      startYmd: z.string().describe('시작일 (형식: YYYYMMDD)'),
      endYmd: z.string().describe('종료일 (형식: YYYYMMDD)'),
      numOfRows: z.number().optional().default(31),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const endpoint = params.level === 'metro' ? 'metcoRegnVisitrDDList' : 'locgoRegnVisitrDDList';
        const result = await client.request(SERVICES.VISITOR, endpoint, toParams({
          startYmd: params.startYmd,
          endYmd: params.endYmd,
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
