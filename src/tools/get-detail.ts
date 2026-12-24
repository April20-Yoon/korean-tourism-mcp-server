import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { LANG_SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerGetDetail(server: McpServer, client: TourismApiClient) {
  server.tool(
    'get_attraction_detail',
    '특정 관광지의 상세 정보를 조회합니다. 기본정보(주소, 전화, 개요), 소개정보(운영시간, 요금), ' +
    '반복정보(객실, 메뉴 등 하위 항목), 이미지를 개별 또는 한 번에 조회 가능. ' +
    'contentId는 search_attractions 등 검색 결과에서 얻을 수 있습니다.',
    {
      contentId: z.string().describe('콘텐츠 ID (검색 결과에서 획득)'),
      contentTypeId: z.string().optional().describe(
        '관광타입 ID (소개정보/반복정보 조회 시 필수. 12:관광지, 14:문화시설, 15:축제, 25:여행코스, 28:레포츠, 32:숙박, 38:쇼핑, 39:음식점)',
      ),
      infoType: z.enum(['common', 'intro', 'info', 'image', 'all']).optional().default('all').describe(
        '조회할 정보 유형 (common:기본정보, intro:소개정보, info:반복정보, image:이미지, all:전부)',
      ),
      language: z.enum(['KOR', 'ENG', 'JPN', 'CHS', 'CHT', 'GER', 'FRE', 'SPN', 'RUS']).optional().default('KOR').describe('응답 언어'),
    },
    async (params) => {
      try {
        const service = LANG_SERVICES[params.language ?? 'KOR'] ?? 'KorService1';
        // 기본정보와 이미지는 contentTypeId를 함께 보내면 거절한다.
        const idOnly = toParams({ contentId: params.contentId });
        const withType = toParams({ contentId: params.contentId, contentTypeId: params.contentTypeId });

        if (params.infoType === 'all') {
          const result = await client.requestMultiple([
            { servicePath: service, endpoint: 'detailCommon2', params: idOnly },
            { servicePath: service, endpoint: 'detailIntro2', params: withType },
            { servicePath: service, endpoint: 'detailInfo2', params: withType },
            { servicePath: service, endpoint: 'detailImage2', params: idOnly },
          ]);
          return toolResult(result);
        }

        const endpointMap: Record<string, string> = {
          common: 'detailCommon2',
          intro: 'detailIntro2',
          info: 'detailInfo2',
          image: 'detailImage2',
        };
        const result = await client.request(
          service,
          endpointMap[params.infoType!],
          params.infoType === 'intro' || params.infoType === 'info' ? withType : idOnly,
        );
        return toolResult(result);
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
