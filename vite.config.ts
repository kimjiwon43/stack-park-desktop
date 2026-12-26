import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// 스토브판(stove.html): 완성된 index.html 에서 원스토어 SDK 를 빼고 deploy/stove-head.html(동의창·위쪽 64px 비우기)을 넣는다.
// index.html 과 게임 코드는 바뀌지 않는다.
function stovePage() {
  return {
    name: 'stove-page',
    enforce: 'post' as const,
    generateBundle(this: { emitFile(f: { type: 'asset'; fileName: string; source: string }): void }, _: unknown, bundle: Record<string, { type: string; source?: string | Uint8Array }>) {
      const page = String(bundle['index.html']?.source ?? '');
      const html = page.replace(/ *<script>\s*\/\* 원스토어[\s\S]*?<\/script>\n/, '').replace(/(?= *<script type="module")/, () => readFileSync('deploy/stove-head.html', 'utf8'));
      if (html.includes('onestore') || !html.includes('stove.js')) throw new Error('stove.html: index.html 구조가 바뀌었다');
      this.emitFile({ type: 'asset', fileName: 'stove.html', source: html });
    },
  };
}

// base './' : 하위 경로 배포에서도 에셋 경로가 깨지지 않게 (G-18)
export default defineConfig({
  base: './',
  plugins: [stovePage()],
  // 모바일/컴퓨터 전용 사이트: 빌드할 때 FORCE_TOUCH=1(모바일) / 0(컴퓨터)로 기본 조작을 고정한다. 비우면 기기에 맞춰 자동
  define: { __FORCE_TOUCH__: JSON.stringify(process.env.FORCE_TOUCH ?? '') },
  // 온라인 서버(bun server/online.mjs)가 켜져 있으면 개발 서버에서도 접속된다
  server: {
    proxy: {
      '/ws': { target: 'ws://127.0.0.1:5190', ws: true },
      '/api': { target: 'http://127.0.0.1:5190' },
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    // 복셀 모델 전수 검사(관람차 24프레임 등)가 개발 서버·에이전트가 함께 돌 때 5초를 넘기는 일이 있었다
    testTimeout: 20000,
  },
});
