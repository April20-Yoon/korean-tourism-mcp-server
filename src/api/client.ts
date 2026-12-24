import { API_PAGES, BASE_URL } from './services.js';

export interface ApiResponse {
  /** 요청 파라미터 오류 등은 response 없이 최상위에 온다 */
  resultCode?: string;
  resultMsg?: string;
  response?: {
    header?: { resultCode: string; resultMsg: string };
    body?: {
      numOfRows?: number;
      pageNo?: number;
      totalCount?: number;
      items?: { item?: unknown[] | unknown };
    };
  };
}

const TIMEOUT_MS = 30000;

/** data.go.kr은 인증키를 Encoding/Decoding 두 형태로 보여준다. 어느 쪽을 붙여넣어도 동작하게 한다. */
export function normalizeKey(raw: string): string {
  const key = raw.trim();
  // 설정 화면에서 값을 비워 두면 치환되지 않은 문자열이 그대로 올 수 있다.
  if (key.startsWith('${')) return '';
  if (!/%[0-9A-Fa-f]{2}/.test(key)) return key;
  try {
    return decodeURIComponent(key);
  } catch {
    return key;
  }
}

function accessDeniedMessage(servicePath: string): string {
  const page = API_PAGES[servicePath];
  const target = page
    ? `"한국관광공사_${page.name}" (https://www.data.go.kr/data/${page.id}/openapi.do)`
    : servicePath;
  return (
    `공공데이터포털이 이 요청을 거절했습니다. 필요한 API: ${target}. ` +
    '가장 흔한 원인은 이 API의 활용신청을 하지 않은 것입니다. 위 주소에서 로그인 후 [활용신청]을 누르세요. ' +
    '방금 신청했다면 반영에 시간이 걸릴 수 있으니 잠시 후 다시 시도하세요. ' +
    '다른 API도 모두 거절된다면 설정에 넣은 인증키가 잘못된 것이니 다시 복사해 넣으세요.'
  );
}

export class TourismApiClient {
  private serviceKey: string;

  constructor(serviceKey: string) {
    this.serviceKey = normalizeKey(serviceKey);
  }

  async request(
    servicePath: string,
    endpoint: string,
    params: Record<string, string | undefined>,
  ): Promise<{ items: unknown[]; totalCount: number; pageNo: number; numOfRows: number }> {
    if (!this.serviceKey) {
      throw new Error(
        '인증키가 설정되지 않았습니다. Claude 앱의 확장 프로그램 설정에서 인증키를 넣으세요. ' +
        '공공데이터포털(data.go.kr)에서 무료로 발급받을 수 있습니다.',
      );
    }

    const url = new URL(`${BASE_URL}/${servicePath}/${endpoint}`);
    url.searchParams.set('serviceKey', this.serviceKey);
    url.searchParams.set('MobileOS', 'ETC');
    url.searchParams.set('MobileApp', 'VisitKoreaMCP');
    url.searchParams.set('_type', 'json');

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, value);
      }
    }

    let res: Response;
    let text: string;
    try {
      res = await fetch(url.toString(), { signal: AbortSignal.timeout(TIMEOUT_MS) });
      text = await res.text();
    } catch (e) {
      // 원래 오류에는 인증키가 든 주소가 섞일 수 있어 그대로 내보내지 않는다.
      throw new Error((e as Error).name === 'TimeoutError'
        ? '공공데이터포털이 30초 안에 응답하지 않았습니다. 잠시 후 다시 시도하세요.'
        : '공공데이터포털에 연결하지 못했습니다. 인터넷 연결이나 회사 방화벽(apis.data.go.kr)을 확인하세요.');
    }

    // 포털은 횟수 초과도 인증 오류와 같은 형태로 알려준다 (코드 22).
    if (res.status === 429 || text.includes('LIMITED_NUMBER_OF_SERVICE_REQUESTS')) {
      throw new Error('오늘 사용할 수 있는 조회 횟수를 넘었습니다 (API마다 하루 1,000건). 내일 다시 시도하세요.');
    }
    if (res.status === 401 || res.status === 403) {
      throw new Error(accessDeniedMessage(servicePath));
    }
    if (!res.ok) {
      throw new Error(`API 요청 실패: HTTP ${res.status} ${res.statusText}`);
    }

    let data: ApiResponse;
    try {
      data = JSON.parse(text) as ApiResponse;
    } catch {
      throw new Error('공공데이터포털이 알아볼 수 없는 응답을 보냈습니다. 잠시 후 다시 시도하세요.');
    }

    const header = data.response?.header ?? data;
    if (header.resultCode !== undefined && header.resultCode !== '0000') {
      throw new Error(`API 에러: [${header.resultCode}] ${header.resultMsg}`);
    }
    if (!data.response) {
      throw new Error('공공데이터포털이 예상과 다른 응답을 보냈습니다. 잠시 후 다시 시도하세요.');
    }

    const body = data.response?.body;
    const rawItems = body?.items?.item;
    const items = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

    return {
      items,
      totalCount: body?.totalCount ?? 0,
      pageNo: body?.pageNo ?? 1,
      numOfRows: body?.numOfRows ?? 10,
    };
  }

  /** 여러 요청을 병렬로 보내고 결과를 합침 */
  async requestMultiple(
    requests: Array<{ servicePath: string; endpoint: string; params: Record<string, string | undefined> }>,
  ): Promise<Record<string, unknown>> {
    const results = await Promise.allSettled(
      requests.map((r) => this.request(r.servicePath, r.endpoint, r.params)),
    );

    const merged: Record<string, unknown> = {};
    for (let i = 0; i < requests.length; i++) {
      const result = results[i];
      const key = requests[i].endpoint;
      if (result.status === 'fulfilled') {
        merged[key] = result.value;
      } else {
        merged[key] = { error: result.reason?.message ?? 'Unknown error' };
      }
    }
    return merged;
  }
}
