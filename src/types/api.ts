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

/** tool 응답 포맷 헬퍼 */
export function toolResult(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

/** tool 에러 응답 헬퍼 */
export function toolError(message: string) {
  return {
    content: [{ type: 'text' as const, text: message }],
    isError: true,
  };
}
