import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { AREA_CODE_DESC } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerGetRegionCodes(server: McpServer, client: TourismApiClient) {
  server.tool(
    'get_region_codes',
    '다른 도구에 넣을 시군구코드를 이름으로 찾기 위한 목록입니다. 시도코드를 주면 그 시도의 시군구 이름과 5자리 코드를 돌려줍니다.',
    { areaCode: z.string().describe(AREA_CODE_DESC) },
    async (params) => {
      try {
        if (params.areaCode.startsWith('36')) return toolResult({ items: [{ name: '세종특별자치시', code: '36110' }] });
        const result = await client.request('KorService2', 'ldongCode2', toParams({
          lDongRegnCd: params.areaCode, numOfRows: 100, pageNo: 1,
        }));
        // 없는 시도코드를 주면 이름이 빈 줄이 하나 온다.
        const items = (result.items as Array<{ code: string; name: string }>).filter((r) => r.name).map((r) => ({
          name: r.name,
          code: `${params.areaCode}${r.code}`,
        }));
        return toolResult({ items }, '이 시도코드에 해당하는 시군구가 없습니다. 시도코드를 확인하세요.');
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
