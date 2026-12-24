import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES, AREA_CODE_DESC, SIGUNGU_CODE_DESC } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerGetAnalytics(server: McpServer, client: TourismApiClient) {
  server.tool(
    'get_tourism_analytics',
    '지역별 관광 수요를 빅데이터로 분석합니다. 3가지 카테고리: ' +
    '(1) 자원수요 - SNS 언급량(레포츠/힐링/미식/체험), 업종별 소비액(쇼핑/식음료/숙박/운송/여가), 내비 검색량(숙박/음식/쇼핑), 문화유형별 내비 검색량 ' +
    '(2) 수요강도 - 체류강도(타권역 방문자비중/숙박비중/숙박일수별), 소비강도(외지인 소비액/비중/1인당 소비) ' +
    '(3) 다양성 - 연령별 방문객수(10~70대), 연령별 소비액, 외국인 소비액/국적별 방문자수. ' +
    '월 단위, 시/도 및 시/군/구 단위 조회.',
    {
      category: z.enum(['demand', 'intensity', 'diversity']).describe(
        '분석 카테고리 (demand: 자원수요, intensity: 수요강도, diversity: 다양성)',
      ),
      subCategory: z.string().describe(
        'demand → service_demand(관광서비스수요) / cultural_demand(문화자원수요) | ' +
        'intensity → stay(체류강도) / expenditure(소비강도) | ' +
        'diversity → tourist(관광객다양성) / expenditure(소비다양성) / international(국제적다양성)',
      ),
      areaCode: z.string().describe(AREA_CODE_DESC),
      signguCode: z.string().optional().describe(SIGUNGU_CODE_DESC),
      baseYm: z.string().describe('조회 기준 연월 (형식: YYYYMM, 예: 202601)'),
      indicator: z.string().optional().describe(
        '세부 지표 코드. 생략 시 전체 조회. 예시: ' +
        'service_demand → 1101:레포츠SNS, 1102:휴식힐링SNS, 1103:미식SNS, 1104:체험SNS, ' +
        '1105:쇼핑업소비, 1106:식음료소비, 1107:숙박업소비, 1108:여가서비스업소비, 1109:운송업소비, ' +
        '1110:내비숙박, 1111:내비음식, 1112:내비쇼핑 | ' +
        'cultural_demand → 1201:문화관광, 1202:레저스포츠, 1203:역사관광, 1204:체험관광, 1205:자연관광 | ' +
        'stay → 2101:타권역방문자비중, 2102:숙박비중, 2103:1박, 2104:2박, 2105:3박이상 | ' +
        'expenditure(intensity) → 2201:외지인소비액, 2202:외지인소비비중, 2203:1인당소비 | ' +
        'tourist → 3101~3107:10대~70대 방문객수 | ' +
        'expenditure(diversity) → 3201~3207:10대~70대 소비액 | ' +
        'international → 3301:외국인소비액, 3302:외국인방문자수, 3303:국적다양성',
      ),
      numOfRows: z.number().optional().default(20),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const routeMap: Record<string, { service: string; endpoint: string; indicatorKey: string }> = {
          'demand:service_demand': { service: SERVICES.DEMAND, endpoint: 'areaTarSvcDemList', indicatorKey: 'tarSvcDemIxCd' },
          'demand:cultural_demand': { service: SERVICES.DEMAND, endpoint: 'areaCulResDemList', indicatorKey: 'culResDemIxCd' },
          'intensity:stay': { service: SERVICES.INTENSITY, endpoint: 'areaTarSjrnDsList', indicatorKey: 'tarSjrnDsIxCd' },
          'intensity:expenditure': { service: SERVICES.INTENSITY, endpoint: 'areaTarExpDsList', indicatorKey: 'tarExpDsIxCd' },
          'diversity:tourist': { service: SERVICES.DIVERSITY, endpoint: 'areaTouDivList', indicatorKey: 'touDivIxCd' },
          'diversity:expenditure': { service: SERVICES.DIVERSITY, endpoint: 'areaExpDivList', indicatorKey: 'expDivIxCd' },
          'diversity:international': { service: SERVICES.DIVERSITY, endpoint: 'areaIntlDivList', indicatorKey: 'intlDivIxCd' },
        };

        const routeKey = `${params.category}:${params.subCategory}`;
        const route = routeMap[routeKey];
        if (!route) {
          return toolError(`잘못된 조합입니다: category=${params.category}, subCategory=${params.subCategory}`);
        }

        const apiParams: Record<string, string | undefined> = {
          baseYm: params.baseYm,
          areaCd: params.areaCode,
          signguCd: params.signguCode,
          numOfRows: String(params.numOfRows),
          pageNo: String(params.pageNo),
        };
        if (params.indicator) {
          apiParams[route.indicatorKey] = params.indicator;
        }

        const result = await client.request(route.service, route.endpoint, apiParams);
        return toolResult(
          result,
          '한국관광공사가 이 지역과 기준 연월의 관광수요 분석 자료를 제공하지 않습니다.',
        );
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
