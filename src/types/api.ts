/** tool 등록 함수의 공통 시그니처 */
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { TourismApiClient } from '../api/client.js';

export type ToolRegistrar = (server: McpServer, client: TourismApiClient) => void;

/** 공통 검색 파라미터를 문자열 Record로 변환하는 유틸 */
export function toParams(obj: Record<string, unknown>): Record<string, string | undefined> {
  const result: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && value !== null && value !== '') {
      result[key] = String(value);
    }
  }
  return result;
}

const NO_DATA_RULE =
  '사용자에게 "자료 없음"이라고 분명히 알리세요. 0이나 "한산하다", "그런 곳이 없다"는 뜻으로 해석하지 말고, 추측이나 다른 지역 자료로 채우지 마세요.';

/** 결과가 비었으면 noData와 안내문을 앞에 붙인다. 빈 목록만 보내면 "0명"이나 "한산함"으로 오해할 수 있다. */
function markNoData(data: unknown, hint?: string): unknown {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return data;
  const result = data as Record<string, unknown>;
  if (!Array.isArray(result.items)) {
    // 상세정보처럼 여러 조회를 묶은 결과는 항목마다 표시한다.
    return Object.fromEntries(Object.entries(result).map(([k, v]) => [k, markNoData(v)]));
  }
  if (result.items.length > 0) return data;
  if (Number(result.totalCount) > 0) {
    return { message: `이 페이지에는 자료가 없습니다. 전체 ${result.totalCount}건이니 pageNo를 줄여 다시 조회하세요.`, ...result };
  }
  const reason = result.message ?? hint ?? '조회한 조건에 맞는 자료가 한국관광공사에 없습니다.';
  return { ...result, noData: true, message: `자료 없음: ${reason} ${NO_DATA_RULE}` };
}

/** tool 응답 포맷 헬퍼. emptyHint는 결과가 없을 때 덧붙일, 그 도구에 맞는 설명이다. */
export function toolResult(data: unknown, emptyHint?: string) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(markNoData(data, emptyHint), null, 2) }],
  };
}

/** tool 에러 응답 헬퍼 */
export function toolError(message: string) {
  return {
    content: [{ type: 'text' as const, text: message }],
    isError: true,
  };
}
