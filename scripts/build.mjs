// 확장 프로그램 파일(.mcpb)을 만든다: npm run build
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stage = join(root, 'build', 'extension');
const release = join(root, 'release');
const run = (script, ...args) => execFileSync(process.execPath, [join(root, 'node_modules', script), ...args], { cwd: root, stdio: 'inherit' });

const manifest = JSON.parse(readFileSync(join(root, 'extension', 'manifest.json'), 'utf8'));
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
if (manifest.version !== pkg.version) throw new Error('manifest.json과 package.json의 버전이 다릅니다.');

run('typescript/bin/tsc', '--noEmit');
rmSync(stage, { recursive: true, force: true });
mkdirSync(join(stage, 'server'), { recursive: true });
mkdirSync(release, { recursive: true });

const result = await build({
  absWorkingDir: root,
  entryPoints: ['src/index.ts'],
  outfile: join(stage, 'server', 'index.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node18',
  format: 'esm',
  charset: 'utf8',
  legalComments: 'none',
  metafile: true,
  // 묶인 CommonJS 패키지가 node 내장 모듈을 require할 수 있게 한다.
  banner: { js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url);" },
});

// 함께 묶인 패키지들의 라이선스 고지
const packages = new Set();
for (const input of Object.keys(result.metafile.inputs)) {
  const m = /^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(input);
  if (m) packages.add(m[1]);
}
const notices = [...packages].sort().map((dir) => {
  const info = JSON.parse(readFileSync(join(root, dir, 'package.json'), 'utf8'));
  const file = readdirSync(join(root, dir)).find((f) => /^licen[sc]e/i.test(f));
  const text = file ? readFileSync(join(root, dir, file), 'utf8') : `License: ${info.license}`;
  return `===== ${info.name} ${info.version} (${info.license}) =====\n\n${text.trim()}\n`;
});
writeFileSync(join(stage, 'THIRD_PARTY_LICENSES.txt'), notices.join('\n'));
cpSync(join(root, 'extension', 'manifest.json'), join(stage, 'manifest.json'));

const out = join(release, 'korean-tourism.mcpb');
if (existsSync(out)) rmSync(out);
run('@anthropic-ai/mcpb/dist/cli/cli.js', 'pack', stage, out);
