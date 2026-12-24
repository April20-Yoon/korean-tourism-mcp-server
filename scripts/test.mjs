// 만들어진 .mcpb를 풀어 실제로 실행하고 모든 도구를 한 번씩 불러 본다.
// 인증키는 환경변수 VISITKOREA_API_KEY로만 받고 출력하지 않는다.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const key = process.env.VISITKOREA_API_KEY?.trim();
if (!key) throw new Error('환경변수 VISITKOREA_API_KEY가 필요합니다.');
const hide = (s) => s.replaceAll(key, '<KEY>').replaceAll(encodeURIComponent(key), '<KEY>');

const dir = mkdtempSync(join(tmpdir(), '관광 mcp 시험 '));
let failed = 0;
const report = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label} | ${hide(detail).replace(/\s+/g, ' ').slice(0, 170)}`);
};

async function connect(apiKey) {
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [join(dir, 'server', 'index.mjs')],
    env: { SystemRoot: process.env.SystemRoot ?? '', VISITKOREA_API_KEY: apiKey },
    stderr: 'ignore',
  }));
  return client;
}
const call = async (client, name, args) => {
  const r = await client.callTool({ name, arguments: args });
  return { isError: !!r.isError, text: r.content[0].text };
};

try {
  execFileSync(process.execPath, [join(root, 'node_modules/@anthropic-ai/mcpb/dist/cli/cli.js'), 'unpack', join(root, 'release', 'korean-tourism.mcpb'), dir], { stdio: 'ignore' });

  const leaks = readdirSync(dir, { recursive: true }).map((f) => join(dir, f)).filter((f) => statSync(f).isFile())
    .filter((f) => { const t = readFileSync(f, 'utf8'); return t.includes(key) || t.includes(encodeURIComponent(key)); });
  report(leaks.length === 0, '설치 파일에 인증키 없음', leaks.join(', '));

  const client = await connect(key);
  const { tools } = await client.listTools();
  report(tools.length === 18, `도구 ${tools.length}개`, tools.map((t) => t.name).join(' '));

  // [도구, 입력, 자료가 0건이어도 통과인지]
  const cases = [
    ['search_attractions', { searchType: 'keyword', keyword: '청산도' }],
    ['search_attractions', { searchType: 'area', areaCode: '50' }],
    ['search_attractions', { searchType: 'location', mapX: 126.977, mapY: 37.5796, radius: 1000 }],
    ['get_attraction_detail', { contentId: '126508', contentTypeId: '12', infoType: 'common' }],
    ['get_attraction_detail', { contentId: '126508', contentTypeId: '12', infoType: 'intro' }],
    ['get_attraction_detail', { contentId: '126508', contentTypeId: '12', infoType: 'info' }],
    ['get_attraction_detail', { contentId: '126508', contentTypeId: '12', infoType: 'image' }],
    ['search_festivals', { eventStartDate: '20260401', areaCode: '11' }],
    ['search_accommodation', { areaCode: '50' }],
    ['search_attractions', { searchType: 'area', areaCode: '36' }],
    ['get_region_codes', { areaCode: '36' }],
    ['search_wellness', { searchType: 'area', areaCode: '12' }],
    ['search_wellness', { searchType: 'keyword', keyword: '온천' }],
    ['search_medical_tourism', { searchType: 'area', areaCode: '11' }],
    ['search_pet_friendly', { searchType: 'area', areaCode: '50' }],
    ['search_barrier_free', { searchType: 'area', areaCode: '12', sigunguCode: '12850' }],
    ['search_barrier_free', { searchType: 'accessibility_detail', contentId: '2824402', contentTypeId: '39' }],
    ['search_pet_friendly', { searchType: 'pet_detail', contentId: '2037306', contentTypeId: '12' }],
    ['get_region_codes', { areaCode: '12' }],
    ['search_camping', { searchType: 'keyword', keyword: '글램핑' }],
    ['search_camping', { searchType: 'location', mapX: 126.75, mapY: 34.32, radius: 20000 }],
    ['get_tourism_analytics', { category: 'demand', subCategory: 'service_demand', areaCode: '11', signguCode: '11110', baseYm: '202509' }, true],
    ['get_visitor_statistics', { level: 'local', regionName: '완도군', startYmd: '20261101', endYmd: '20261103' }],
    ['predict_congestion', { areaCode: '11', signguCode: '11110' }],
    ['find_related_attractions', { type: 'related', searchMethod: 'keyword', keyword: '불국사', areaCode: '47', signguCode: '47130' }],
    ['find_related_attractions', { type: 'hub', areaCode: '12', signguCode: '12850' }],
    ['get_tourism_photos', { source: 'gallery', keyword: '완도' }],
    ['get_tourism_photos', { source: 'contest' }],
    ['get_audio_guide', { contentType: 'story', searchType: 'keyword', keyword: '경복궁' }],
    ['get_trail_courses', { type: 'course' }],
    ['search_tourism_jobs', { searchType: 'list' }],
    ['search_tourism_jobs', { searchType: 'list', keyword: '호텔' }],
  ];
  let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (next < cases.length) {
      const [name, args, emptyOk] = cases[next++];
      try {
        const r = await call(client, name, args);
        const empty = !r.isError && !(JSON.parse(r.text).items?.length > 0);
        report(!r.isError && (!empty || emptyOk), `${name} ${JSON.stringify(args)}${empty ? ' (0건)' : ''}`, r.text);
      } catch (e) {
        report(false, name, e.message);
      }
    }
  }));

  // 자료가 없으면 "자료 없음"이라고 알려야 한다.
  const none = { mapX: 131.5, mapY: 38.5, radius: 1000 }; // 동해 한가운데
  const word = '없는이름가나다라';
  const emptyCases = [
    ['predict_congestion', { areaCode: '12', signguCode: '12850' }],
    ['get_tourism_analytics', { category: 'demand', subCategory: 'service_demand', areaCode: '12', signguCode: '12850', baseYm: '202509' }],
    ['search_attractions', { searchType: 'keyword', keyword: word }],
    ['search_attractions', { searchType: 'location', ...none }],
    ['get_attraction_detail', { contentId: '1', infoType: 'common' }],
    ['search_festivals', { eventStartDate: '20990101', areaCode: '12' }],
    ['search_accommodation', { areaCode: '99' }],
    ['search_wellness', { searchType: 'keyword', keyword: word }],
    ['search_medical_tourism', { searchType: 'keyword', keyword: word }],
    ['search_pet_friendly', { searchType: 'keyword', keyword: word }],
    ['search_barrier_free', { searchType: 'keyword', keyword: word }],
    ['search_camping', { searchType: 'location', ...none }],
    ['get_visitor_statistics', { level: 'local', regionName: '완도군', startYmd: '20270101', endYmd: '20270102' }],
    ['get_visitor_statistics', { level: 'local', regionName: word, startYmd: '20261101', endYmd: '20261101' }],
    ['find_related_attractions', { type: 'related', searchMethod: 'keyword', keyword: word, areaCode: '12', signguCode: '12850' }],
    ['get_tourism_photos', { source: 'gallery', keyword: word }],
    ['get_audio_guide', { contentType: 'story', searchType: 'keyword', keyword: word }],
    ['search_tourism_jobs', { searchType: 'list', pageNo: 1, keyword: word }],
    ['get_region_codes', { areaCode: '99' }],
  ];
  for (const [name, args] of emptyCases) {
    const r = await call(client, name, args);
    report(!r.isError && r.text.includes('"noData": true') && r.text.includes('자료 없음'), `없음 안내 ${name} ${JSON.stringify(args)}`, r.text);
  }
  const jobs = JSON.parse((await call(client, 'search_tourism_jobs', { searchType: 'list', numOfRows: 1 })).text);
  const job = await call(client, 'search_tourism_jobs', { searchType: 'detail', contentId: jobs.items[0].empmnInfoNo });
  report(!job.isError && !job.text.includes('noData'), '채용공고 상세', job.text);
  const past = await call(client, 'search_attractions', { searchType: 'keyword', keyword: '청산도', pageNo: 50 });
  report(!past.text.includes('noData') || !past.text.includes('"totalCount": 3'), '마지막 쪽을 넘긴 조회', past.text);
  const all = await call(client, 'get_attraction_detail', { contentId: '126970', contentTypeId: '12' });
  report(!all.isError && !all.text.includes('noData'), '자료가 있으면 안내 없음', all.text);
  await client.close();

  // 흔한 실수: 잘못된 키, 빈 값, 앞뒤 공백, Encoding 형태의 키
  const probe = ['search_attractions', { searchType: 'keyword', keyword: '경복궁' }];
  const encoded = [...key].map((c) => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join('');
  await Promise.all([
    ['잘못된 키 안내', 'wrong-key-123', (r) => r.isError && r.text.includes('15101578')],
    ['빈 키 안내', '', (r) => r.isError && r.text.includes('인증키가 설정되지')],
    ['미치환 값 안내', '${user_config.api_key}', (r) => r.isError && r.text.includes('인증키가 설정되지')],
    ['공백이 붙은 키', `  ${key}\n`, (r) => !r.isError],
    ['Encoding 키', encoded, (r) => !r.isError],
  ].map(async ([label, k, check]) => {
    const c = await connect(k);
    const r = await call(c, ...probe);
    report(check(r), label, r.text);
    await c.close();
  }));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(failed ? `실패 ${failed}건` : '모두 통과');
process.exitCode = failed ? 1 : 0;
