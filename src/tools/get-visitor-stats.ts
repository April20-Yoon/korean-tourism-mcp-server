import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';
import { SERVICES } from '../api/services.js';
import { toParams, toolResult, toolError } from '../types/api.js';

type Row = Record<string, string | undefined>;

const PAGE_SIZE = 10000;
const MAX_DAYS = 92;

function parseYmd(ymd: string): number {
  const m = /^(\d{4})(\d{2})(\d{2})$/.exec(ymd);
  if (!m) throw new Error(`날짜 형식이 잘못되었습니다: ${ymd} (YYYYMMDD)`);
  const time = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  if (new Date(time).toISOString().slice(0, 10).replaceAll('-', '') !== ymd) {
    throw new Error(`존재하지 않는 날짜입니다: ${ymd}`);
  }
  return time;
}

/** 이 API는 지역 조건을 받지 않으므로 기간 내 전국 자료를 끝까지 받는다. */
async function fetchAll(client: TourismApiClient, endpoint: string, startYmd: string, endYmd: string): Promise<Row[]> {
  const rows: Row[] = [];
  for (let pageNo = 1; ; pageNo++) {
    const page = await client.request(SERVICES.VISITOR, endpoint, toParams({
      startYmd, endYmd, numOfRows: PAGE_SIZE, pageNo,
    }));
    rows.push(...(page.items as Row[]));
    if (rows.length >= page.totalCount) return rows;
    if (page.items.length === 0) {
      throw new Error(`자료를 끝까지 받지 못했습니다 (${rows.length}/${page.totalCount}건). 다시 시도하세요.`);
    }
  }
}

export function registerGetVisitorStats(server: McpServer, client: TourismApiClient) {
  server.tool(
    'get_visitor_statistics',
    '광역/기초 지자체별 일별 방문자수 통계를 조회합니다. KT(내국인)+SKT(외국인) 이동통신 데이터 기반. ' +
    '현지인/외지인/외국인 구분. 시/도 단위(metro) 또는 시/군/구 단위(local) 선택. 지정한 지역의 자료만 반환합니다. ' +
    '지역은 regionName(예: "완도군")으로 지정하는 것을 권장합니다. 행정구역 통합으로 코드가 시기별로 다를 수 있습니다. ' +
    '최근 몇 주는 자료가 아직 없을 수 있으니 결과의 lastDate를 확인하세요. ' +
    '예: "완도군 11월 방문자수", "서울 외국인 방문 통계"',
    {
      level: z.enum(['metro', 'local']).describe('조회 단위 (metro: 광역 시/도, local: 기초 시/군/구)'),
      regionName: z.string().optional().describe('지역 이름 (local: "완도군", metro: "서울"). 일부만 써도 됨. 코드보다 우선'),
      areaCode: z.string().optional().describe('법정동 시도코드 (예: 11 서울, 50 제주)'),
      signguCode: z.string().optional().describe('시군구코드 5자리 (local에서 사용, 예: 11110 종로구)'),
      startYmd: z.string().describe('시작일 (형식: YYYYMMDD)'),
      endYmd: z.string().describe(`종료일 (형식: YYYYMMDD, 최대 ${MAX_DAYS}일)`),
    },
    async (params) => {
      try {
        const local = params.level === 'local';
        const name = params.regionName?.replace(/\s/g, '');
        if (!name && !params.areaCode && !(local && params.signguCode)) {
          throw new Error('지역을 지정하세요. 예: regionName "완도군"');
        }
        const days = (parseYmd(params.endYmd) - parseYmd(params.startYmd)) / 86400000 + 1;
        if (days < 1) throw new Error('종료일이 시작일보다 빠릅니다.');
        if (days > MAX_DAYS) throw new Error(`한 번에 최대 ${MAX_DAYS}일까지 조회할 수 있습니다. 기간을 나누세요.`);

        const endpoint = local ? 'locgoRegnVisitrDDList' : 'metcoRegnVisitrDDList';
        const all = await fetchAll(client, endpoint, params.startYmd, params.endYmd);
        const codeOf = (r: Row) => String((local ? r.signguCode : r.areaCode) ?? '');
        const nameOf = (r: Row) => String((local ? r.signguNm : r.areaNm) ?? '');

        const rows = all.filter((r) => {
          if (name) return nameOf(r).replace(/\s/g, '').includes(name);
          if (local && params.signguCode) return codeOf(r) === params.signguCode;
          return local ? codeOf(r).startsWith(params.areaCode!) : codeOf(r) === params.areaCode;
        });

        if (rows.length === 0) {
          return toolResult({
            items: [],
            message: all.length === 0
              ? '이 기간의 자료가 아직 없습니다. 더 이전 날짜로 조회하세요.'
              : '기간 자료는 있지만 지정한 지역이 없습니다. regionName으로 다시 조회하거나 level을 확인하세요.',
          });
        }

        const dates = [...new Set(rows.map((r) => r.baseYmd ?? ''))].sort();
        const regions = [...new Set(rows.map((r) => `${codeOf(r)} ${nameOf(r)}`))];
        const totals: Record<string, Record<string, number>> = {};
        for (const r of rows) {
          const region = (totals[`${codeOf(r)} ${nameOf(r)}`] ??= {});
          const type = r.touDivNm ?? '';
          region[type] = (region[type] ?? 0) + Number(r.touNum);
        }
        for (const region of Object.values(totals)) {
          for (const type of Object.keys(region)) region[type] = Math.round(region[type]);
        }

        return toolResult({
          regions,
          requestedDays: days,
          daysWithData: dates.length,
          firstDate: dates[0],
          lastDate: dates[dates.length - 1],
          ...(dates.length < days && {
            missingNote: `요청한 ${days}일 중 ${days - dates.length}일은 자료가 없습니다. 합계에 빠져 있으니 사용자에게 알리고, 0명으로 해석하지 마세요.`,
          }),
          totalsNote: '일별 방문자수를 더한 값입니다. 같은 사람이 여러 날 중복 집계될 수 있습니다.',
          totals,
          items: rows.map((r) => ({
            date: r.baseYmd, day: r.daywkDivNm, region: nameOf(r), code: codeOf(r),
            type: r.touDivNm, visitors: Number(r.touNum),
          })),
        });
      } catch (e) {
        return toolError((e as Error).message);
      }
    },
  );
}
