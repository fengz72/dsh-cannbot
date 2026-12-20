import { DEFAULT_VISION_MODELS } from './constants.js'

export function inputModalitiesOf(id, config) {
  return (config?.visionModels ?? DEFAULT_VISION_MODELS).includes(id) ? ['text', 'image'] : ['text']
}

export function reasoningOf(model) {
  let levels
  if (model.startsWith('glm')) levels = ['low', 'high', 'max']
  else if (model.startsWith('deepseek')) levels = ['off', 'low', 'medium', 'high', 'xhigh', 'max']
  else if (model.startsWith('qwen')) levels = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']
  else return undefined
  return { efforts: levels.map(id => ({ id, name: id[0].toUpperCase() + id.slice(1) })) }
}

export function thinkingParams(model, effort) {
  if (effort === undefined) return {}
  if (effort !== 'off') return { reasoning_effort: effort }
  if (model.startsWith('deepseek')) return { thinking: { type: 'disabled' } }
  if (model.startsWith('qwen')) return { reasoning_effort: 'none' }
  return {}
}
