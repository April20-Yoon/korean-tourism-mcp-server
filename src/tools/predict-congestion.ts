import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES, AREA_CODE_DESC, SIGUNGU_CODE_DESC } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerPredictCongestion(server: McpServer, client: TourismApiClient) {
  server.tool(
    'predict_congestion',
    '관광지의 향후 30일 혼잡도를 예측합니다. KT 이동통신 + 머신러닝 기반 (2018년~ 패턴 학습). ' +
    '가장 붐비는 시기=100 기준 상대값(0~100). 평일/공휴일/휴가시즌 반영. ' +
    '예: "이번 주말 경복궁 붐빌까?", "다음 주 제주도 혼잡도"',
    {
      areaCode: z.string().describe(AREA_CODE_DESC),
      signguCode: z.string().describe(SIGUNGU_CODE_DESC),
      numOfRows: z.number().optional().default(30),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const result = await client.request(SERVICES.CONGESTION, 'tatsCnctrRatedList', toParams({
          areaCd: params.areaCode,
          signguCd: params.signguCode,
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
        }));
        return toolResult(
          result,
          '한국관광공사가 이 지역의 혼잡도 예측을 제공하지 않습니다. 예측은 일부 지역만 있습니다. 붐비지 않는다는 뜻이 아닙니다.',
        );
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
