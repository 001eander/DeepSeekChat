import type { MessageUsage } from '../api/types.js'
import { getVisibleMessages } from './branches.js'
import { getContextRounds } from './reply.js'
import type { Session } from './types.js'

/** 一条回复结束时的上下文 token：本次输入（含缓存命中）加上输出。 */
export const getUsageTokens = (usage: MessageUsage) =>
  usage.input_tokens +
  usage.cache_creation_input_tokens +
  usage.cache_read_input_tokens +
  usage.output_tokens

/**
 * 当前分支下一次占用上下文的 token 数。
 * 正在请求的回复已有用量时取它；否则取最后一组会进入下一轮请求的提问与可用回答。
 * 该回答没有用量时返回 null，不用更早的数值代替，以免漏算后面的上下文。
 */
export const getContextUsedTokens = (session: Session): number | null => {
  const visible = getVisibleMessages(session)
  const last = visible.at(-1)
  if (
    last?.role === 'assistant' &&
    (last.status === 'pending' || last.status === 'streaming') &&
    last.usage
  ) {
    return getUsageTokens(last.usage)
  }
  const round = getContextRounds(visible).at(-1)
  const usage = round?.[1].usage
  return usage ? getUsageTokens(usage) : null
}
