import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerGetAudioGuide(server: McpServer, client: TourismApiClient) {
  server.tool(
    'get_audio_guide',
    '전국 관광지의 역사/문화 음성 해설(오디 Odii)을 조회합니다. 한/영/중/일 4개 언어. ' +
    '"관광지 → 이야기" 2단계 구조 (관광지 안에 여러 이야기 포함). ' +
    '관광지명, 주소, 이야기 제목, 대본 텍스트, 음성파일 URL, 사진 제공. ' +
    '예: "경주 오디오 가이드", "근처 음성 해설", "불국사 역사 이야기"',
    {
      contentType: z.enum(['theme', 'story']).describe(
        '콘텐츠 유형 (theme: 관광지 목록, story: 이야기/해설 목록)',
      ),
      searchType: z.enum(['list', 'location', 'keyword']).describe(
        '검색 방식 (list: 전체목록, location: GPS 주변, keyword: 키워드)',
      ),
      keyword: z.string().optional().describe('검색 키워드'),
      mapX: z.number().optional().describe('GPS 경도'),
      mapY: z.number().optional().describe('GPS 위도'),
      radius: z.number().optional().default(5000).describe('검색 반경 (미터)'),
      langCode: z.enum(['ko', 'en', 'zh', 'ja']).optional().default('ko').describe('언어 (ko/en/zh/ja)'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const endpointMap: Record<string, Record<string, string>> = {
          theme: { list: 'themeBasedList', location: 'themeLocationBasedList', keyword: 'themeSearchList' },
          story: { list: 'storyBasedList', location: 'storyLocationBasedList', keyword: 'storySearchList' },
        };
        const endpoint = endpointMap[params.contentType][params.searchType];

        const apiParams: Record<string, unknown> = {
          langCode: params.langCode,
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
        };

        if (params.searchType === 'location') {
          apiParams.mapX = params.mapX;
          apiParams.mapY = params.mapY;
          apiParams.radius = params.radius;
        } else if (params.searchType === 'keyword') {
          apiParams.keyword = params.keyword;
        }

        const result = await client.request(SERVICES.AUDIO_GUIDE, endpoint, toParams(apiParams));
        return toolResult(result);
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
