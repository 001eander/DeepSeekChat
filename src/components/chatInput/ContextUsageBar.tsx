import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { useTranslate } from '../../i18n/index.js'
import { getModelContextWindow } from '../../services/api/client.js'
import { getContextUsedTokens } from '../../services/chat/context.js'
import { CHAT_MODEL } from '../../services/chat/model.js'
import type { Session } from '../../services/chat/types.js'
import { useSettings } from '../../services/settings.js'
import styles from './ContextUsageBar.module.css'

/** 超过该比例即用红色提醒；正好 80% 仍是正常状态。 */
const WARNING_RATIO = 0.8

/** 输入框上方的上下文占用条：只显示比例，达到警戒线后变红。 */
export const ContextUsageBar = ({ session }: { session: Session }) => {
  const t = useTranslate()
  const apiKey = useSettings((state) => state.apiKey)
  const used = getContextUsedTokens(session)
  const [windowInfo, setWindowInfo] = useState<{ apiKey: string; size: number | null } | null>(null)

  // 切换会话时重试一次失败的获取；成功的元数据已在请求层缓存。
  useEffect(() => {
    if (!apiKey) {
      return
    }
    let active = true
    void getModelContextWindow(apiKey, CHAT_MODEL).then((size) => {
      if (active) {
        setWindowInfo({ apiKey, size })
      }
    })
    return () => {
      active = false
    }
  }, [apiKey, session.id])

  const contextWindow = windowInfo?.apiKey === apiKey ? windowInfo.size : null
  if (used === null || contextWindow === null) {
    return null
  }

  const ratio = used / contextWindow
  const over = ratio > WARNING_RATIO
  const filled = Math.min(1, Math.max(0, ratio))
  const percent = ratio > 0 && ratio < 0.01 ? '<1' : Number((ratio * 100).toFixed(1))

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={t('contextUsageLabel')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(filled * 1000) / 10}
        aria-valuetext={t(over ? 'contextUsageWarning' : 'contextUsageValue', { percent })}
      >
        <div
          className={clsx(styles.fill, over && styles.over)}
          style={{ width: `${filled * 100}%`, minWidth: used > 0 ? 2 : undefined }}
        />
      </div>
    </div>
  )
}
