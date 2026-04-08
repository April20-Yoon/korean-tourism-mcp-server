import { BASE_URL } from './services.js';

export interface ApiResponse {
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

export class TourismApiClient {
  private serviceKey: string;

  constructor(serviceKey: string) {
    this.serviceKey = serviceKey;
  }

  async request(
    servicePath: string,
    endpoint: string,
    params: Record<string, string | undefined>,
  ): Promise<{ items: unknown[]; totalCount: number; pageNo: number; numOfRows: number }> {
    if (!this.serviceKey) {
      throw new Error(
        'API 키가 설정되지 않았습니다. 환경변수 VISITKOREA_API_KEY를 설정하세요. ' +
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

    const res = await fetch(url.toString());

    if (!res.ok) {
      throw new Error(`API 요청 실패: HTTP ${res.status} ${res.statusText}`);
    }

    const data = (await res.json()) as ApiResponse;

    const header = data.response?.header;
    if (header && header.resultCode !== '0000') {
      throw new Error(`API 에러: [${header.resultCode}] ${header.resultMsg}`);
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
