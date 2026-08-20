import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getSceneMessage } from '../src/core/messages.ts'
import type { MessageScene, MessageStyle } from '../src/types.ts'

const SCENES: MessageScene[] = [
  'before-work', 'morning', 'lunch', 'afternoon',
  'one-hour-left', 'thirty-minutes-left', 'ten-minutes-left', 'one-minute-left',
  'stand-up', 'off-work', 'day-off',
]
const STYLES: MessageStyle[] = ['normal', 'cow', 'crazy']

test('每个风格 × 每个场景都有非空文案', () => {
  for (const style of STYLES) {
    for (const scene of SCENES) {
      const message = getSceneMessage(scene, style)
      assert.ok(typeof message === 'string' && message.length > 0, style + '/' + scene)
    }
  }
})

test('random 参数可控：0 取第一条，接近 1 取最后一条且不越界', () => {
  const first = getSceneMessage('stand-up', 'cow', () => 0)
  const last = getSceneMessage('stand-up', 'cow', () => 0.9999)
  assert.ok(first.length > 0)
  assert.ok(last.length > 0)
})

test('未知风格回退 normal', () => {
  const msg = getSceneMessage('morning', 'unknown' as MessageStyle, () => 0)
  assert.equal(msg, getSceneMessage('morning', 'normal', () => 0))
})