import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerGetTrails(server: McpServer, client: TourismApiClient) {
  server.tool(
    'get_trail_courses',
    '코리아둘레길 284개 트래킹 코스의 GPX 경로, 거리, 소요시간을 조회합니다. ' +
    '걷기/자전거 코스 목록과, 코스를 구성하는 세부 길 정보 제공. ' +
    'GPX 데이터는 스마트워치 등에 활용 가능. ' +
    '예: "걷기 코스 추천", "제주 올레길 코스", "자전거 코스"',
    {
      type: z.enum(['course', 'route']).describe(
        '조회 유형 (course: 코스 목록, route: 코스 내 세부 길 목록)',
      ),
      courseId: z.string().optional().describe('코스 ID (route 조회 시 특정 코스의 길 목록)'),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const endpoint = params.type === 'course' ? 'courseList' : 'routeList';
        const result = await client.request(SERVICES.TRAILS, endpoint, toParams({
          crsId: params.courseId,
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
