import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import { nodeResolve } from '@rollup/plugin-node-resolve';
import typescript from '@rollup/plugin-typescript';

// - TS 컴파일러가 주입하는 무상태 헬퍼. 사본이 늘어도 무해해 인라인 허용
const INLINE_ALLOWED = ['tslib'];

const readManifest = (pkgDir) =>
  JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));

/**
 * 라이브러리 패키지 공용 output 설정.
 *
 * - preserveModules로 src 구조를 유지해야 package.json exports의 깊은 서브패스가 해석됨
 */
export function createOutputs({ sourcemap = false } = {}) {
  return ['esm', 'cjs'].map((format) => ({
    format,
    dir: 'dist',
    sourcemap,
    preserveModules: true,
    preserveModulesRoot: 'src',
    entryFileNames: `[name].${format === 'esm' ? 'mjs' : 'cjs'}`,
    // - default만 있는 모듈은 rollup 기본값이 `module.exports = X`인데,
    //   `.d.cts`의 `export default`는 `exports.default`를 뜻해 서로 어긋남
    ...(format === 'cjs' ? { exports: 'named' } : {}),
  }));
}

/**
 * package.json `exports`로부터 rollup 엔트리 도출.
 *
 * - src를 통째로 훑어 엔트리로 넘기면 아무도 import하지 않는 테스트·데드코드까지 빌드됨
 * - 공개 진입점만 엔트리로 두면 나머지는 import 그래프에서 자동으로 가지치기됨
 */
export function resolveEntries(pkgDir) {
  const { exports: exportsMap } = readManifest(pkgDir);
  if (!exportsMap) {
    throw new Error(
      `${pkgDir}: package.json에 exports가 없어 엔트리를 도출할 수 없음`,
    );
  }

  const entries = Object.entries(exportsMap).map(([subpath, target]) => {
    const importTarget = typeof target === 'string' ? target : target.import;
    const dist =
      typeof importTarget === 'string' ? importTarget : importTarget?.default;
    if (!dist) {
      throw new Error(`${pkgDir}: exports "${subpath}"에 import 대상이 없음`);
    }
    const rel = dist.replace(/^\.\/dist\//, '').replace(/\.(mjs|cjs)$/, '');
    const source = ['ts', 'tsx']
      .map((ext) => join(pkgDir, 'src', `${rel}.${ext}`))
      .find(existsSync);

    if (!source) {
      throw new Error(
        `${pkgDir}: exports "${subpath}" (${dist})에 대응하는 src 파일 없음`,
      );
    }
    return source;
  });

  return [...new Set(entries)];
}

/**
 * package.json 선언 의존성으로부터 rollup `external` 도출.
 *
 * - dependencies/peerDependencies는 소비자가 설치하므로 인라인 금지 대상
 * - 손으로 유지하면 서브패스(`react/jsx-runtime`)나 신규 의존성이 누락되어 dist에 사본이 박힘
 * - 소비자가 버전을 올려도 그 사본은 남아 한 번들에 두 버전 공존(React면 훅 디스패처 붕괴)
 *
 * @param {string} pkgDir package.json이 있는 디렉토리
 * @param {(string|RegExp)[]} extra 매니페스트에 없는 external (external 의존성의 transitive import 등)
 */
export function createExternal(pkgDir, extra = []) {
  const pkg = readManifest(pkgDir);
  const declared = [
    ...Object.keys(pkg.peerDependencies ?? {}),
    ...Object.keys(pkg.dependencies ?? {}),
  ];

  const matches = (id, name) => id === name || id.startsWith(`${name}/`);

  return (id) =>
    declared.some((name) => matches(id, name)) ||
    extra.some((p) => (p instanceof RegExp ? p.test(id) : matches(id, p)));
}

const RELATIVE_SPECIFIER = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.[^'"]*)\2/g;

// - 번들 키는 항상 posix 구분자
const posixJoin = (dir, spec) =>
  (dir === '.' ? spec : `${dir}/${spec}`)
    .split('/')
    .reduce((acc, part) => {
      if (part === '.' || part === '') return acc;
      if (part === '..') return acc.slice(0, -1);
      return [...acc, part];
    }, [])
    .join('/');

/**
 * 선언 파일의 상대 specifier에 대상 형식의 확장자를 붙인다.
 *
 * - 번들에 존재하는 선언 파일로 해석해 디렉토리 진입점(`./x` → `./x/index`)까지 처리
 */
const rewriteSpecifiers = (source, fileDir, declarations, ext) =>
  source.replace(RELATIVE_SPECIFIER, (match, head, quote, spec) => {
    if (/\.(mjs|cjs|js|json)$/.test(spec)) return match;
    const resolved = declarations.has(`${posixJoin(fileDir, spec)}.d.ts`)
      ? spec
      : declarations.has(`${posixJoin(fileDir, spec)}/index.d.ts`)
        ? `${spec}/index`
        : null;
    return resolved ? `${head}${quote}${resolved}.${ext}${quote}` : match;
  });

/**
 * `.d.ts`로부터 `.d.mts`/`.d.cts`를 생성한다.
 *
 * - 선언 파일은 대응 JS의 모듈 형식을 함께 표현함. `.mjs`에는 `.d.mts`, `.cjs`에는 `.d.cts`가 필요
 * - 형식이 어긋나면 CJS 파일에 ESM 선언이 붙어 타입과 런타임이 다른 말을 함(attw: Masquerading as ESM)
 * - ESM 선언은 상대 specifier에 확장자가 있어야 node16 해석이 성공함
 * - 파일시스템이 아니라 번들에서 읽는다. rollup의 쓰기와 경합하면 빈 파일이 생성됨
 */
export function emitDualDeclarations() {
  return {
    name: 'emit-dual-declarations',
    generateBundle(_options, bundle) {
      const declarations = new Set(
        Object.keys(bundle).filter((name) => name.endsWith('.d.ts')),
      );

      for (const fileName of declarations) {
        const asset = bundle[fileName];
        const source = String(asset.source ?? asset.code ?? '');
        const fileDir = fileName.includes('/')
          ? fileName.slice(0, fileName.lastIndexOf('/'))
          : '.';
        const base = fileName.slice(0, -'.d.ts'.length);

        for (const [suffix, jsExt] of [
          ['mts', 'mjs'],
          ['cts', 'cjs'],
        ]) {
          this.emitFile({
            type: 'asset',
            fileName: `${base}.d.${suffix}`,
            source: rewriteSpecifiers(source, fileDir, declarations, jsExt),
          });
        }
      }
    },
  };
}

/**
 * external 누락으로 의존성이 dist에 복사되는 것을 빌드 시점에 차단.
 *
 * - rollup은 external이 아닌 node_modules 모듈을 `dist/node_modules/` 아래로 emit함
 * - 배포 워크플로가 패키지 build를 직접 호출해, 루트 스크립트나 turbo 태스크에 붙인 검사는 미실행
 */
export function failOnVendoredDeps({ allow = INLINE_ALLOWED } = {}) {
  return {
    name: 'fail-on-vendored-deps',
    generateBundle(_options, bundle) {
      const vendored = Object.keys(bundle).filter(
        (file) =>
          file.includes('node_modules') &&
          !allow.some((name) => file.includes(`/${name}/`)),
      );
      if (vendored.length === 0) return;

      const sample = vendored.slice(0, 5).join('\n  - ');
      this.error(
        `external로 처리되지 않은 의존성이 dist에 복사되려 합니다:\n  - ${sample}` +
          (vendored.length > 5 ? `\n  ... 외 ${vendored.length - 5}개` : '') +
          `\n\n- package.json의 dependencies/peerDependencies 선언 여부 확인` +
          `\n- external 의존성의 transitive import면 createExternal 두 번째 인자에 추가`,
      );
    },
  };
}

/**
 * 라이브러리 패키지의 rollup 설정 전체를 구성한다.
 *
 * - 엔트리·output·external·선언 파일은 package.json에서 도출되므로 패키지가 적지 않음
 * - 패키지가 넘기는 것은 자기만의 사정(전처리 플러그인, transitive external 등)뿐
 *
 * @param {string} pkgDir package.json이 있는 디렉토리
 * @param {object} [options]
 * @param {import('rollup').Plugin[]} [options.plugins] typescript 이전에 끼울 전처리 플러그인
 * @param {(string|RegExp)[]} [options.external] 매니페스트에 없는 external
 * @param {boolean} [options.sourcemap]
 * @param {string} [options.tsconfig]
 */
export function defineLibrary(pkgDir, options = {}) {
  const {
    plugins = [],
    external = [],
    sourcemap = false,
    tsconfig = 'tsconfig.build.json',
  } = options;

  return [
    {
      input: resolveEntries(pkgDir),
      output: createOutputs({ sourcemap }),
      plugins: [
        ...plugins,
        typescript({ tsconfig, filterRoot: false }),
        json(),
        nodeResolve({ preferBuiltins: false }),
        commonjs(),
        emitDualDeclarations(),
        failOnVendoredDeps(),
      ],
      external: createExternal(pkgDir, external),
      // - turbo가 여러 태스크 로그를 한 화면에 출력하므로, 지우면 webview 접속 링크까지 사라짐
      watch: { clearScreen: false },
    },
  ];
}
