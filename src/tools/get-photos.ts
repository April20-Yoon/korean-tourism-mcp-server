import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerGetPhotos(server: McpServer, client: TourismApiClient) {
  server.tool(
    'get_tourism_photos',
    '한국 관광사진 10만장과 공모전 수상작을 검색합니다. 공공누리 1유형으로 자유롭게 다운로드/활용 가능. ' +
    '사진 제목, 촬영장소, 촬영일, 촬영자, 키워드 태그, 웹용 이미지 URL 제공. ' +
    '예: "경주 관광사진", "가을 풍경 사진", "공모전 수상작"',
    {
      source: z.enum(['gallery', 'contest']).describe(
        '사진 출처 (gallery: 관광사진갤러리 10만장, contest: 공모전 수상작)',
      ),
      keyword: z.string().optional().describe('검색 키워드'),
      contentId: z.string().optional().describe('사진 ID (상세 조회 시)'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
      arrange: z.enum(['A', 'C', 'D', 'O', 'Q', 'R']).optional(),
    },
    async (params) => {
      try {
        let service: string;
        let endpoint: string;

        if (params.source === 'contest') {
          service = SERVICES.PHOTO_CONTEST;
          endpoint = 'phokoAwrdList';
        } else if (params.contentId) {
          service = SERVICES.PHOTO_GALLERY;
          endpoint = 'galleryDetailList1';
        } else if (params.keyword) {
          service = SERVICES.PHOTO_GALLERY;
          endpoint = 'gallerySearchList1';
        } else {
          service = SERVICES.PHOTO_GALLERY;
          endpoint = 'galleryList1';
        }

        const result = await client.request(service, endpoint, toParams({
          keyword: params.keyword,
          contentId: params.contentId,
          numOfRows: params.numOfRows,
          pageNo: params.pageNo,
          arrange: params.arrange,
        }));
        return toolResult(result);
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
