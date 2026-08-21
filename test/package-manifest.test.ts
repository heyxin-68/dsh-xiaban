import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

interface PackageManifest {
  name?: string
  license?: string
  repository?: { type?: string; url?: string }
  homepage?: string
  bugs?: { url?: string }
  engines?: Record<string, string>
  files?: string[]
  dependencies?: Record<string, string>
  peerDependencies?: Record<string, string>
  dsh?: {
    bundle?: { patch?: string }
    client?: { platform?: string }
  }
}

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as PackageManifest

test('发布清单声明可安装的 DSH bundle 与 Web 客户端', () => {
  assert.equal(manifest.name, 'dsh-workbuddy')
  assert.equal(manifest.dsh?.bundle?.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh?.client?.platform, 'web')
})

test('发布文件使用白名单且不包含本地依赖缓存', () => {
  assert.deepEqual(manifest.files, [
    'lib',
    'cordis.patch.yml',
    'docs/settings-expanded.png',
    'README.md',
    'LICENSE',
  ])
  assert.equal(manifest.files?.some((entry) => entry.includes('pnpm-store')), false)
})

test('官方 DSH 包由宿主提供，发布元数据完整', () => {
  assert.equal(manifest.license, 'MIT')
  assert.deepEqual(manifest.repository, {
    type: 'git',
    url: 'git+https://github.com/heyxin-68/dsh-workbuddy.git',
  })
  assert.equal(manifest.homepage, 'https://github.com/heyxin-68/dsh-workbuddy#readme')
  assert.equal(manifest.bugs?.url, 'https://github.com/heyxin-68/dsh-workbuddy/issues')
  assert.equal(manifest.engines?.node, '>=22.19.0')
  assert.equal(manifest.dependencies?.['@deepseek-ai/dsh-settings'], undefined)
  assert.equal(manifest.dependencies?.['@deepseek-ai/schemastery'], undefined)
  assert.ok(manifest.peerDependencies?.['@deepseek-ai/dsh-settings'])
  assert.ok(manifest.peerDependencies?.['@deepseek-ai/schemastery'])
})
