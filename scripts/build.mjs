/**
 * 构建两个产物：
 * 1. lib/index.js —— 宿主入口（ESM，@deepseek-ai/* 走运行时解析）；
 * 2. lib/client.js —— 浏览器 bundle：esbuild 打成 CJS 主体后，
 *    包进 window.__ModuleLoader__.load({ id, factory }) 的工厂壳。
 *    react / react/jsx-runtime 与所有 @deepseek-ai/* 由 DSH 模块加载器提供。
 *
 * 说明：这里走 esbuild CLI（execFileSync + stdio inherit），
 * 因为 JS API 会以 pipe stdio spawn 服务进程，在受限沙箱里不可用。
 */
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const lib = path.join(root, 'lib')
mkdirSync(lib, { recursive: true })

// esbuild 官方 CLI shim：内部以 stdio inherit 转发给平台二进制
const shim = path.join(path.dirname(require.resolve('esbuild')), '..', 'bin', 'esbuild')
function esbuild(args) {
  execFileSync(process.execPath, [shim, ...args], { stdio: 'inherit', cwd: root })
}

// ---- 宿主入口 ----
esbuild([
  'src/index.ts',
  '--bundle',
  '--format=esm',
  '--platform=node',
  '--target=node22',
  '--external:@deepseek-ai/*',
  '--sourcemap',
  '--outfile=lib/index.js',
])

// ---- 浏览器 bundle ----
const bodyPath = path.join(lib, '.client-body.cjs')
esbuild([
  'src/client/index.ts',
  '--bundle',
  '--format=cjs',
  '--platform=neutral',
  '--target=es2020',
  '--jsx=automatic',
  '--external:react',
  '--external:react-dom',
  '--external:react/jsx-runtime',
  '--external:@deepseek-ai/*',
  '--outfile=' + path.relative(root, bodyPath),
])

const body = readFileSync(bodyPath, 'utf8')
const wrapped = [
  'window.__ModuleLoader__.load({',
  '\tid: "dsh-workbuddy",',
  '\tfactory: (require) => {',
  '\t\tvar module = { exports: {} };',
  '\t\tvar exports = module.exports;',
  body,
  '\t\treturn module.exports;',
  '\t},',
  '});',
  '',
].join('\n')
writeFileSync(path.join(lib, 'client.js'), wrapped)
rmSync(bodyPath)
console.log('built lib/index.js + lib/client.js')