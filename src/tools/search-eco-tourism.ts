import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

export function registerSearchEcoTourism(server: McpServer, client: TourismApiClient) {
  server.tool(
    'search_eco_tourism',
    '친환경 관광 및 공정관광(지역경제 활성화 연계) 관광지를 검색합니다. ' +
    '생태관광지 이름, 개요, 주소, 전화번호, 대표이미지 제공.',
    {
      areaCode: z.string().optional().describe(
        '지역코드 (1:서울, 2:인천, 3:대전, 4:대구, 5:광주, 6:부산, 7:울산, 8:세종, ' +
        '31:경기, 32:강원, 33:충북, 34:충남, 35:경북, 36:경남, 37:전북, 38:전남, 39:제주)',
      ),
      numOfRows: z.number().optional().default(10),
      pageNo: z.number().optional().default(1),
    },
    async (params) => {
      try {
        const result = await client.request(SERVICES.ECO, 'areaBasedList1', toParams({
          areaCode: params.areaCode,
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
