window.__ModuleLoader__.load({
  id: 'dsh-cannbot',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } = React

    const NS = 'dsh-cannbot'
    const SETTINGS_NS = 'llm-cannbot'
    const SETTINGS_NS_FALLBACK = 'include:llm-cannbot'
    const STATUS_PATH = '/dsh-cannbot/account'

    const MESSAGES = {
      zh: {
        nav: 'CANNBOT',
        login: '登录并验证', logout: '退出登录', replace: '切换账号', stored: 'DSH 凭据服务',
        none: '未登录', env: '环境变量 CANNBOT_VK', expires: '令牌有效期至',
        'account.session': 'DSH 拒绝了本地请求，请完全退出并重新启动桌面版。',
        'account.invalid': 'VK 为空或格式不正确，请检查是否含有空格或换行。',
        'account.timeout': '连接 CANNBOT 超时，请检查网络或代理后重试。',
        'account.network': '无法连接 CANNBOT，请检查网络、代理或 TLS 证书。',
        'account.gateway': 'CANNBOT 认证服务返回异常，请稍后重试。',
        'account.storage': '无法更新 DSH 凭据，请检查凭据服务和文件权限。',
        accountError: '操作失败，请重新打开 CANNBOT 设置后重试。', working: '正在处理…',
        title: 'CANNBOT 连接',
        intro: '使用 Virtual Key 登录。插件自动续期并同步模型。',
        'footer.title': 'CANNBOT',
        'footer.hint': '由 dsh-cannbot 管理；在设置 → CANNBOT 中可完整配置。',
        'footer.expand': '展开配置',
        'status.loading': '正在读取状态…',
        'status.unavailable': '状态接口不可用',
        'status.desktop': '请在本机 DSH Web 界面登录，或设置 CANNBOT_VK 后启动 DSH。',
        'status.ready': '已连接',
        'status.inactive': '未激活',
        'section.credentials': '账号与凭据',
        'section.credentialsHint': '在此输入的 VK 由 DSH 凭据服务保存。认证和续期会向 CANNBOT 提交本机 MAC 地址。',
        'section.models': '模型目录',
        'section.image': '图片',
        'section.advanced': '刷新与容量',
        'vk': '虚拟密钥（VK）',
        'refresh': '刷新模型目录',
        'refreshing': '正在刷新…',
        'lastRefresh': '最近刷新',
        'never': '尚未刷新',
        'failure.auth': '认证失败，请检查 VK',
        'failure.network': '模型目录端点不可达',
        'failure.server': '模型目录端点拒绝了请求',
        'failure.unknown': '模型目录刷新失败',
        'modelCount': '模型数量',
        'modelSearch': '搜索模型',
        'modelId': '模型 ID',
        'modelName': '显示名',
        'context': '上下文',
        'maxTokens': '输出上限',
        'image': '图片',
        'noModels': '当前目录没有模型。',
        'noMatch': '没有匹配的模型。',
        'visionExtra': '不在当前目录、但仍保留在图片列表中的模型',
        'visionHint': '只对实测能读图的模型开放图片。未列出的模型按纯文本处理。',
        'visionFallback': '图片模型 id（逗号分隔）',
        'visionFallbackHint': '状态接口不可用时，仍可在这里维护图片模型列表。',
        'save': '保存更改',
        'saving': '正在保存…',
        'saved': '已保存',
        'saveFailed': '保存失败，请重试',
        'conflict': '保存失败：配置已在其他窗口修改，请重试',
        'noChanges': '没有需要保存的更改',
        'reset': '恢复默认',
        'resetField': '恢复 {field} 的默认值',
        'statusUnavailable': '状态不可用',
        'readOnly': '当前配置只读。',
        'version': '版本',
        'docs': '文档',
        'field.catalogRefreshMs': '目录刷新间隔（毫秒）',
        'field.streamIdleTimeoutMs': '上游空闲超时（毫秒）',
        'field.defaultContextWindow': '默认上下文窗口',
        'field.defaultMaxTokens': '默认输出上限',
        'field.requestImagePixelBudget': '单图像素预算',
        'field.requestImageMaxBytes': '单图编码字节上限',
        'field.maxRequestImageBytes': '单请求图片总字节',
        'field.maxRequestImages': '单请求图片数量',
        'field.imageOffloadCountQuantum': '超限降级步长',
        'hint.catalogRefreshMs': '0 表示关闭定时刷新；仍可手动刷新。',
        'hint.streamIdleTimeoutMs': '一次上游读取允许的最长空闲时间。',
        'hint.defaultContextWindow': '目录没有提供上下文长度时使用的兜底值。',
        'hint.defaultMaxTokens': '目录没有提供输出上限时使用的兜底值。',
        'hint.requestImagePixelBudget': '等比缩放后的像素上限，不会放大图片。',
        'hint.requestImageMaxBytes': '单张图片编码后的字节目标。',
        'hint.maxRequestImageBytes': '累计 base64 图片超出时，DSH 会把最旧图片替换为占位文本。',
        'hint.maxRequestImages': '网关未公布数量限制；字节预算才是当前实际约束。',
        'hint.imageOffloadCountQuantum': '计数超限时一次移除的图片数，不得大于数量上限。',
        'invalid.number': '请输入正整数',
        'invalid.range': '数值超出允许范围',
        'invalid.quantum': '降级步长不能大于图片数量上限',
        'invalid.budget': '单图字节上限不能大于请求总字节上限',
        'config.loading': '正在加载配置…',
        'config.unavailable': '当前宿主没有提供可编辑的 CANNBOT 配置。',
        'config.blocked': '配置尚未加载，可能还在启动中。',
        'saveConflictHint': '若冲突持续，请刷新页面后重试。',
        'modelsFooter': 'CANNBOT 设置',
      },
      en: {
        login: 'Sign in', logout: 'Sign out', replace: 'Switch account', stored: 'DSH credential store',
        none: 'Signed out', env: 'CANNBOT_VK environment variable', expires: 'Token expires',
        'account.session': 'DSH rejected the local request. Quit and restart the desktop app.',
        'account.invalid': 'Enter a valid VK without spaces or line breaks.',
        'account.timeout': 'CANNBOT timed out. Check the network or proxy.',
        'account.network': 'Cannot reach CANNBOT. Check the network, proxy or TLS certificates.',
        'account.gateway': 'Unexpected CANNBOT authentication response. Try again later.',
        'account.storage': 'Cannot update DSH credentials. Check the credential service and file permissions.',
        accountError: 'Reopen CANNBOT settings and try again.', working: 'Working…',
        nav: 'CANNBOT',
        title: 'CANNBOT connection',
        intro: 'Sign in with a Virtual Key. Tokens renew and models sync automatically.',
        'footer.title': 'CANNBOT',
        'footer.hint': 'Managed by dsh-cannbot. Open Settings → CANNBOT for the full editor.',
        'footer.expand': 'Open settings',
        'status.loading': 'Reading status…',
        'status.unavailable': 'Status unavailable',
        'status.desktop': 'Sign in from the local DSH Web UI or start DSH with CANNBOT_VK.',
        'status.ready': 'Connected',
        'status.inactive': 'Inactive',
        'section.credentials': 'Account and credentials',
        'section.credentialsHint': 'DSH stores keys entered here. Login and renewal send the host MAC address to CANNBOT.',
        'section.models': 'Model catalog',
        'section.image': 'Images',
        'section.advanced': 'Refresh and capacity',
        'vk': 'Virtual key (VK)',
        'refresh': 'Refresh models',
        'refreshing': 'Refreshing…',
        'lastRefresh': 'Last refresh',
        'never': 'Never',
        'failure.auth': 'Authentication failed. Check your VK.',
        'failure.network': 'Model catalog endpoint unreachable',
        'failure.server': 'Model catalog endpoint rejected the request',
        'failure.unknown': 'Model catalog refresh failed',
        'modelCount': 'Models',
        'modelSearch': 'Search models',
        'modelId': 'Model ID',
        'modelName': 'Display name',
        'context': 'Context',
        'maxTokens': 'Max output',
        'image': 'Image',
        'noModels': 'The current catalog is empty.',
        'noMatch': 'No matching models.',
        'visionExtra': 'Models kept in the image list even though the current catalog does not offer them',
        'visionHint': 'Images are enabled only for measured models. Unlisted models are treated as text-only.',
        'visionFallback': 'Image model ids (comma separated)',
        'visionFallbackHint': 'When the status endpoint is unavailable, maintain the image list here.',
        'save': 'Save changes',
        'saving': 'Saving…',
        'saved': 'Saved',
        'saveFailed': 'Save failed; try again',
        'conflict': 'Save failed: the configuration changed in another window; try again',
        'noChanges': 'No changes to save',
        'reset': 'Restore default',
        'resetField': 'Restore the default for {field}',
        'statusUnavailable': 'Status unavailable',
        'readOnly': 'This configuration is read-only.',
        'version': 'Version',
        'docs': 'Documentation',
        'field.catalogRefreshMs': 'Catalog refresh interval (ms)',
        'field.streamIdleTimeoutMs': 'Upstream idle timeout (ms)',
        'field.defaultContextWindow': 'Default context window',
        'field.defaultMaxTokens': 'Default max output',
        'field.requestImagePixelBudget': 'Per-image pixel budget',
        'field.requestImageMaxBytes': 'Per-image encoded byte cap',
        'field.maxRequestImageBytes': 'Request image byte budget',
        'field.maxRequestImages': 'Request image count',
        'field.imageOffloadCountQuantum': 'Overflow offload step',
        'hint.catalogRefreshMs': '0 disables the timer; manual refresh still works.',
        'hint.streamIdleTimeoutMs': 'Longest idle time allowed for one upstream read.',
        'hint.defaultContextWindow': 'Fallback when the catalog does not provide a context window.',
        'hint.defaultMaxTokens': 'Fallback when the catalog does not provide an output cap.',
        'hint.requestImagePixelBudget': 'Pixel cap after proportional scaling; images are never enlarged.',
        'hint.requestImageMaxBytes': 'Encoded-byte target for one image.',
        'hint.maxRequestImageBytes': 'When accumulated base64 images exceed this, DSH replaces the oldest images with placeholders.',
        'hint.maxRequestImages': 'The gateway publishes no count limit; the byte budget is the operative cap.',
        'hint.imageOffloadCountQuantum': 'Images removed per count overflow; must not exceed the count bound.',
        'invalid.number': 'Enter a positive integer',
        'invalid.range': 'Value is outside the allowed range',
        'invalid.quantum': 'The offload step cannot exceed the image count bound',
        'invalid.budget': 'The per-image cap cannot exceed the request byte budget',
        'config.loading': 'Loading configuration…',
        'config.unavailable': 'This host does not expose an editable CANNBOT configuration.',
        'config.blocked': 'Configuration is not loaded yet; the host may still be starting.',
        'saveConflictHint': 'If the conflict persists, refresh the page and try again.',
        'modelsFooter': 'CANNBOT settings',
      },
    }

    const NUMBER_FIELDS = [
      { key: 'catalogRefreshMs', min: 0, max: 604_800_000, section: 'advanced' },
      { key: 'streamIdleTimeoutMs', min: 1_000, max: 86_400_000, section: 'advanced' },
      { key: 'defaultContextWindow', min: 1, section: 'advanced' },
      { key: 'defaultMaxTokens', min: 1, section: 'advanced' },
      { key: 'requestImagePixelBudget', min: 1, section: 'image' },
      { key: 'requestImageMaxBytes', min: 1, section: 'image' },
      { key: 'maxRequestImageBytes', min: 1, section: 'image' },
      { key: 'maxRequestImages', min: 1, section: 'image' },
      { key: 'imageOffloadCountQuantum', min: 1, section: 'image' },
    ]

    const CSS = `
      .cannbot-page { display:flex; flex-direction:column; gap:16px; max-width:980px; padding:4px 0 28px; color:var(--dsw-alias-label-primary); }
      .cannbot-page * { box-sizing:border-box; }
      .cannbot-header { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; flex-wrap:wrap; }
      .cannbot-title { margin:0; font-size:18px; line-height:1.4; font-weight:600; }
      .cannbot-intro { margin:6px 0 0; color:var(--dsw-alias-label-secondary); font-size:13px; line-height:1.6; max-width:680px; }
      .cannbot-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
      .cannbot-card { border:1px solid var(--dsw-alias-border-l2); border-radius:12px; background:var(--dsw-alias-settings-card-fill); padding:16px; }
      .cannbot-cardHead { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:12px; }
      .cannbot-cardTitle { margin:0; font-size:14px; font-weight:600; }
      .cannbot-cardHint { margin:4px 0 0; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:1.5; }
      .cannbot-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); gap:12px; }
      .cannbot-field { display:flex; flex-direction:column; gap:6px; min-width:0; }
      .cannbot-label { font-size:12px; color:var(--dsw-alias-label-secondary); }
      .cannbot-input { width:100%; border:1px solid var(--dsw-alias-border-l3); border-radius:8px; background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); padding:7px 9px; font:inherit; font-size:13px; }
      .cannbot-input:focus-visible, .cannbot-button:focus-visible, .cannbot-summary:focus-visible { outline:2px solid var(--dsw-alias-state-business-primary); outline-offset:2px; }
      .cannbot-input[aria-invalid="true"] { border-color:var(--dsw-alias-state-error-primary); }
      .cannbot-hint { color:var(--dsw-alias-label-tertiary); font-size:11px; line-height:1.45; }
      .cannbot-error { color:var(--dsw-alias-state-error-primary); font-size:12px; line-height:1.45; }
      .cannbot-button { border:1px solid var(--dsw-alias-border-l3); border-radius:8px; background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground); padding:7px 12px; font:inherit; font-size:12px; cursor:pointer; }
      .cannbot-button:hover:not(:disabled) { background:var(--dsw-alias-button-primary-hover); }
      .cannbot-button:disabled { opacity:.55; cursor:not-allowed; }
      .cannbot-button.secondary { background:transparent; color:var(--dsw-alias-label-primary); }
      .cannbot-button.secondary:hover:not(:disabled) { background:var(--dsw-alias-interactive-bg-hover); }
      .cannbot-button.quiet { background:transparent; border-color:transparent; color:var(--dsw-alias-label-secondary); padding:3px 6px; }
      .cannbot-button.quiet:hover:not(:disabled) { background:var(--dsw-alias-interactive-bg-hover); }
      .cannbot-badge { display:inline-flex; align-items:center; gap:6px; border-radius:999px; padding:3px 9px; font-size:12px; border:1px solid var(--dsw-alias-border-l3); color:var(--dsw-alias-label-secondary); white-space:nowrap; }
      .cannbot-dot { width:7px; height:7px; border-radius:50%; background:var(--dsw-alias-label-tertiary); display:inline-block; }
      .cannbot-dot.ok { background:var(--dsw-alias-state-success-primary); }
      .cannbot-dot.warn { background:var(--dsw-alias-state-warn-label); }
      .cannbot-dot.error { background:var(--dsw-alias-state-error-primary); }
      .cannbot-notice { border-radius:8px; padding:8px 10px; font-size:12px; border:1px solid var(--dsw-alias-border-l2); }
      .cannbot-notice.ok { color:var(--dsw-alias-state-success-primary); }
      .cannbot-notice.error { color:var(--dsw-alias-state-error-primary); }
      .cannbot-notice.info { color:var(--dsw-alias-label-secondary); }
      .cannbot-tableWrap { overflow-x:auto; border:1px solid var(--dsw-alias-border-l2); border-radius:10px; }
      .cannbot-table { width:100%; border-collapse:collapse; font-size:12px; min-width:560px; }
      .cannbot-table th, .cannbot-table td { text-align:left; padding:8px 10px; border-bottom:1px solid var(--dsw-alias-border-l2); vertical-align:middle; }
      .cannbot-table th { color:var(--dsw-alias-label-secondary); font-weight:500; background:var(--dsw-alias-bg-module-platform); }
      .cannbot-table tr:last-child td { border-bottom:0; }
      .cannbot-mono { font-family:ui-monospace, SFMono-Regular, Menlo, monospace; font-size:11px; }
      .cannbot-endpoint { display:block; min-width:0; max-width:100%; overflow-wrap:anywhere; word-break:break-word; }
      .dsh-cannbotionGrid { grid-template-columns: repeat(auto-fit,minmax(280px,1fr)); }
      .cannbot-check { width:16px; height:16px; accent-color:var(--dsw-alias-state-business-primary); }
      .cannbot-inline { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
      .cannbot-tags { display:flex; gap:6px; flex-wrap:wrap; margin-top:8px; }
      .cannbot-tag { border:1px solid var(--dsw-alias-border-l2); border-radius:999px; padding:2px 8px; font-size:11px; color:var(--dsw-alias-label-secondary); }
      .cannbot-footer { border:1px solid var(--dsw-alias-border-l2); border-radius:12px; background:var(--dsw-alias-settings-card-fill); margin-top:12px; }
      .cannbot-summary { list-style:none; cursor:pointer; padding:12px 16px; display:flex; align-items:center; justify-content:space-between; gap:12px; }
      .cannbot-summary::-webkit-details-marker { display:none; }
      .cannbot-summaryText { display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:13px; }
      .cannbot-footerBody { display:flex; flex-direction:column; gap:16px; border-top:1px solid var(--dsw-alias-border-l2); padding:16px; }
      .cannbot-footerBody * { box-sizing:border-box; }
      @media (max-width: 640px) {
        .cannbot-card { padding:12px; }
        .cannbot-header { align-items:stretch; }
        .cannbot-actions { width:100%; }
        .cannbot-button { min-height:36px; }
      }
    `

    /** One namespace's live form snapshot. */
    function useForm(form) {
      return useSyncExternalStore(
        (listener) => form.subscribe(listener),
        () => form.getSnapshot(),
      )
    }

    /** Read the Host status document; unavailable is a normal posture, not an error UI. */
    function useStatus() {
      const [state, setState] = useState({ kind: 'loading' })
      const load = useCallback(async (signal) => {
        try {
          const response = await fetch(STATUS_PATH, {
            headers: { accept: 'application/json', 'x-dsh-cannbot': '1' }, redirect: 'error',
            credentials: 'same-origin',
            cache: 'no-store',
            ...(signal === undefined ? {} : { signal }),
          })
          if (!response.ok) throw new Error(`status ${response.status}`)
          const data = await response.json()
          setState({ kind: 'ready', data })
        } catch (error) {
          if (error?.name === 'AbortError') return
          setState({ kind: 'unavailable' })
        }
      }, [])
      useEffect(() => {
        const controller = new AbortController()
        void load(controller.signal)
        return () => controller.abort()
      }, [load])
      useEffect(() => {
        if (!state.data?.catalog?.isRefreshing) return
        const timer = setTimeout(() => void load(), 1200)
        return () => clearTimeout(timer)
      }, [state, load])
      return [state, load]
    }

    function formatTime(value) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
      try {
        return new Date(value).toLocaleString()
      } catch {
        return undefined
      }
    }

    function numberError(field, raw, t) {
      if (raw === '') return undefined
      const value = Number(raw)
      if (!Number.isInteger(value)) return t('invalid.number')
      if (value < field.min) return t('invalid.range')
      if (field.max !== undefined && value > field.max) return t('invalid.range')
      return undefined
    }

    function dotClass(state) {
      if (state === 'ok') return 'cannbot-dot ok'
      if (state === 'warn') return 'cannbot-dot warn'
      if (state === 'error') return 'cannbot-dot error'
      return 'cannbot-dot'
    }

    function Badge({ text, state }) {
      return h('span', { className: 'cannbot-badge' },
        h('span', { className: dotClass(state), 'aria-hidden': true }),
        text)
    }

    function Notice({ notice }) {
      if (notice === undefined) return null
      return h('p', {
        className: `cannbot-notice ${notice.kind}`,
        role: notice.kind === 'error' ? 'alert' : 'status',
        'aria-live': notice.kind === 'error' ? 'assertive' : 'polite',
      }, notice.text)
    }

    function Card({ title, hint, children, actions }) {
      return h('section', { className: 'cannbot-card' },
        h('div', { className: 'cannbot-cardHead' },
          h('div', null,
            h('h3', { className: 'cannbot-cardTitle' }, title),
            hint === undefined ? null : h('p', { className: 'cannbot-cardHint' }, hint)),
          actions === undefined ? null : h('div', { className: 'cannbot-actions' }, actions)),
        children)
    }

    /**
     * The one editor, rendered full-page in Settings and folded into the
     * Models page footer. Both instances share the Host form, so a save in one
     * is visible to the other through the settings mirror.
     */
    function CannbotPanel(props) {
      const { form, getForm, t, mode = 'page' } = props
      const [status, reloadStatus] = useStatus()
      const statusData = status.kind === 'ready' ? status.data : undefined
      const activeForm = useMemo(
        () => getForm?.(statusData?.settingsNs) ?? form,
        [getForm, statusData?.settingsNs, form],
      )
      const snapshot = useForm(activeForm)
      const [drafts, setDrafts] = useState({})
      const [visionDraft, setVisionDraft] = useState(null)
      const [saving, setSaving] = useState(false)
      const [notice, setNotice] = useState(undefined)
      const [search, setSearch] = useState('')
      const timers = useRef([])
      const idPrefix = useId()

      const value = snapshot.value ?? {}
      const user = snapshot.user ?? {}
      const writable = snapshot.writable === true
      useEffect(() => () => {
        for (const timer of timers.current) clearTimeout(timer)
        timers.current = []
      }, [])

      const modelRows = useMemo(() => {
        const rows = Array.isArray(statusData?.models) ? statusData.models : []
        const query = search.trim().toLowerCase()
        if (query === '') return rows
        return rows.filter((model) =>
          String(model.id).toLowerCase().includes(query)
          || String(model.name ?? '').toLowerCase().includes(query))
      }, [statusData, search])

      const modelIds = useMemo(() => new Set((statusData?.models ?? []).map((model) => model.id)), [statusData])
      const effectiveVision = Array.isArray(visionDraft)
        ? visionDraft
        : Array.isArray(value.visionModels) ? value.visionModels : []
      const visionSet = useMemo(() => new Set(effectiveVision), [effectiveVision])
      const extraVision = effectiveVision.filter((id) => !modelIds.has(id))

      const draftValue = (key) => drafts[key] ?? (value[key] === undefined ? '' : String(value[key]))
      const numericDirty = NUMBER_FIELDS.some((field) =>
        drafts[field.key] !== undefined
        && drafts[field.key] !== (value[field.key] === undefined ? '' : String(value[field.key])))
      const visionDirty = visionDraft !== null
        && JSON.stringify(visionDraft) !== JSON.stringify(Array.isArray(value.visionModels) ? value.visionModels : [])
      const dirty = numericDirty || visionDirty

      const showNotice = (kind, text) => {
        setNotice({ kind, text })
        for (const timer of timers.current) clearTimeout(timer)
        timers.current = []
        if (kind !== 'error') {
          timers.current.push(setTimeout(() => setNotice(undefined), 4000))
        }
      }

      const resetDrafts = () => {
        const next = {}
        for (const field of NUMBER_FIELDS) next[field.key] = value[field.key] === undefined ? '' : String(value[field.key])
        setDrafts(next)
        setVisionDraft(null)
      }

      const fieldNumber = (key) => {
        const raw = String(draftValue(key)).trim()
        return raw === '' ? Number(value[key]) : Number(raw)
      }

      const collectOps = () => {
        const ops = []
        for (const field of NUMBER_FIELDS) {
          const raw = String(draftValue(field.key)).trim()
          const error = numberError(field, raw, t)
          if (error !== undefined) return { error, field: field.key }
          if (raw === '') {
            if (user[field.key] !== undefined) ops.push({ op: 'unset', path: [field.key] })
            continue
          }
          const valueNumber = Number(raw)
          if (valueNumber !== value[field.key]) ops.push({ op: 'set', path: [field.key], value: valueNumber })
        }
        if (fieldNumber('imageOffloadCountQuantum') > fieldNumber('maxRequestImages')) {
          return { error: t('invalid.quantum'), field: 'imageOffloadCountQuantum' }
        }
        if (fieldNumber('requestImageMaxBytes') > fieldNumber('maxRequestImageBytes')) {
          return { error: t('invalid.budget'), field: 'requestImageMaxBytes' }
        }
        if (visionDirty) {
          ops.push({ op: 'set', path: ['visionModels'], value: [...(visionDraft ?? [])] })
        }
        return { ops }
      }

      const save = async () => {
        if (!writable || saving) return
        const collected = collectOps()
        if (collected.error !== undefined) {
          showNotice('error', collected.error)
          return
        }
        if (collected.ops.length === 0) {
          showNotice('info', t('noChanges'))
          return
        }
        setSaving(true)
        try {
          const accepted = await activeForm.mutate(collected.ops)
          if (!accepted) {
            showNotice('error', `${t('conflict')} ${t('saveConflictHint')}`)
            return
          }
          setVisionDraft(null)
          setDrafts((current) => {
            const next = { ...current }
            for (const op of collected.ops) delete next[op.path[0]]
            return next
          })
          showNotice('ok', t('saved'))
          void reloadStatus()
        } catch {
          showNotice('error', t('saveFailed'))
        } finally {
          setSaving(false)
        }
      }

      const resetField = async (key) => {
        if (!writable || saving) return
        try {
          const accepted = await activeForm.unset(key)
          if (!accepted) {
            showNotice('error', t('conflict'))
            return
          }
          setDrafts((current) => {
            const next = { ...current }
            delete next[key]
            return next
          })
          showNotice('ok', t('saved'))
        } catch {
          showNotice('error', t('saveFailed'))
        }
      }

      const resetVision = async () => {
        if (!writable || saving) return
        try {
          const accepted = await activeForm.unset('visionModels')
          if (!accepted) {
            showNotice('error', t('conflict'))
            return
          }
          setVisionDraft(null)
          showNotice('ok', t('saved'))
        } catch {
          showNotice('error', t('saveFailed'))
        }
      }

      const keyInput = useRef(null)
      const accountAction = async (action) => {
        if (saving) return
        setSaving(true)
        setNotice(undefined)
        try {
          const vk = action === 'login' ? keyInput.current.value.trim() : undefined
          if (keyInput.current) keyInput.current.value = ''
          const response = await fetch(STATUS_PATH, {
            method: 'POST', credentials: 'same-origin', redirect: 'error',
            headers: { 'content-type': 'application/json', 'x-dsh-cannbot': '1' },
            body: JSON.stringify({ action, vk }),
          })
          if (!response.ok) {
            const data = await response.json().catch(() => null)
            const code = [401, 403].includes(response.status) ? 'session' : data?.error
            const known = ['session', 'invalid', 'timeout', 'network', 'gateway', 'storage']
            const message = known.includes(code) ? 'account.' + code : code === 'auth' ? 'failure.auth' : 'accountError'
            showNotice('error', t(message))
            return
          }
          await reloadStatus()
        } catch {
          showNotice('error', t('accountError'))
        } finally {
          setSaving(false)
        }
      }

      const toggleVision = (modelId, checked) => {
        const next = new Set(effectiveVision)
        if (checked) next.add(modelId)
        else next.delete(modelId)
        setVisionDraft([...next])
      }

      const updateVisionText = (text) => {
        const ids = text.split(',').map((id) => id.trim()).filter((id) => id !== '')
        setVisionDraft([...new Set(ids)])
      }

      if (snapshot.status === 'loading') {
        return h('p', { className: 'cannbot-hint' }, t('config.loading'))
      }
      if (snapshot.status === 'unavailable') {
        return h('p', { className: 'cannbot-error' }, t('config.unavailable'))
      }

      const signedIn = statusData && statusData.source !== 'none'
      const ready = signedIn && statusData.expiresAt > Date.now() && statusData.catalog.lastFailure !== 'auth'
      const statusBadge = h(Badge, {
        text: !statusData ? t('status.' + status.kind) : ready ? t('status.ready') : t(signedIn ? 'status.inactive' : 'none'),
        state: ready ? 'ok' : 'warn',
      })
      const credentialsCard = h(Card, {
        title: t('section.credentials'), hint: t('section.credentialsHint'),
        actions: statusData?.writable && signedIn ? h('button', {
          type: 'button', className: 'cannbot-button secondary', disabled: saving,
          onClick: () => void accountAction('logout'),
        }, t('logout')) : null,
      }, statusData ? h('div', { className: 'cannbot-field' },
        h('div', { className: 'cannbot-inline' },
          h('strong', null, t(statusData.source)),
          statusData.expiresAt ? h('span', { className: 'cannbot-hint' },
            t('expires') + ' ' + formatTime(statusData.expiresAt)) : null),
        statusData.writable ? h('form', {
          className: 'cannbot-inline',
          onSubmit: e => { e.preventDefault(); void accountAction('login') },
        },
          h('input', {
            ref: keyInput, type: 'password', autoComplete: 'off', spellCheck: false, required: true,
            maxLength: 4096, 'aria-label': t('vk'), placeholder: 'vk-…', disabled: saving,
            className: 'cannbot-input', style: { flex: '1 1 190px' },
          }),
          h('button', { className: 'cannbot-button', type: 'submit', disabled: saving },
            t(saving ? 'working' : signedIn ? 'replace' : 'login')))
          : signedIn ? null : h('p', null, t('status.desktop')))
        : h('p', null, t('status.desktop')))

      const modelsBody = status.kind !== 'ready'
        ? h('div', { className: 'cannbot-field' },
          h('label', { className: 'cannbot-label', htmlFor: `${idPrefix}-vision` }, t('visionFallback')),
          h('input', {
            id: `${idPrefix}-vision`,
            className: 'cannbot-input',
            type: 'text',
            value: effectiveVision.join(', '),
            disabled: !writable || saving,
            onChange: (event) => updateVisionText(event.target.value),
          }),
          h('span', { className: 'cannbot-hint' }, t('visionFallbackHint')))
        : h('div', null,
          statusData.catalog?.lastFailure === undefined
            ? null
            : h('p', { className: 'cannbot-error' },
              t(`failure.${statusData.catalog.lastFailure}`)),
          h('div', { className: 'cannbot-field' },
            h('label', { className: 'cannbot-label', htmlFor: `${idPrefix}-search` }, t('modelSearch')),
            h('input', {
              id: `${idPrefix}-search`,
              className: 'cannbot-input',
              type: 'search',
              value: search,
              onChange: (event) => setSearch(event.target.value),
            })),
          h('div', { className: 'cannbot-tableWrap' },
            h('table', { className: 'cannbot-table' },
              h('thead', null,
                h('tr', null,
                  h('th', { scope: 'col' }, t('image')),
                  h('th', { scope: 'col' }, t('modelId')),
                  h('th', { scope: 'col' }, t('modelName')),
                  h('th', { scope: 'col' }, t('context')),
                  h('th', { scope: 'col' }, t('maxTokens')))),
              h('tbody', null,
                modelRows.length === 0
                  ? h('tr', null,
                    h('td', { colSpan: 5, className: 'cannbot-hint' },
                      (statusData.models ?? []).length === 0 ? t('noModels') : t('noMatch')))
                  : modelRows.map((model) => h('tr', { key: model.id },
                    h('td', null,
                      h('input', {
                        className: 'cannbot-check',
                        type: 'checkbox',
                        checked: visionSet.has(model.id),
                        disabled: !writable || saving,
                        'aria-label': `${t('image')}: ${model.id}`,
                        onChange: (event) => toggleVision(model.id, event.target.checked),
                      })),
                    h('td', { className: 'cannbot-mono' }, model.id),
                    h('td', null, model.name ?? model.id),
                    h('td', null, model.contextWindow ?? '—'),
                    h('td', null, model.maxTokens ?? '—')))))),
          extraVision.length === 0
            ? null
            : h('div', { className: 'cannbot-tags' },
              h('span', { className: 'cannbot-hint' }, t('visionExtra')),
              ...extraVision.map((id) => h('span', { className: 'cannbot-tag cannbot-mono', key: id }, id))),
          h('p', { className: 'cannbot-hint' }, t('visionHint')))

      const modelsCard = h(Card, {
        title: t('section.models'),
        hint: status.kind === 'ready'
          ? `${t('modelCount')}: ${statusData.modelCount ?? 0} · ${t('lastRefresh')}: ${formatTime(statusData.catalog?.lastRefreshAt) ?? t('never')}`
          : t('status.desktop'),
        actions: h('button', {
          type: 'button',
          className: 'cannbot-button secondary',
          disabled: !signedIn || saving,
          onClick: () => { void accountAction('refresh') },
        }, saving ? t('refreshing') : t('refresh')),
      }, modelsBody)

      const renderField = (field) => {
        const id = `${idPrefix}-${field.key}`
        const raw = draftValue(field.key)
        const error = numberError(field, String(raw).trim(), t)
        return h('div', { className: 'cannbot-field', key: field.key },
          h('label', { className: 'cannbot-label', htmlFor: id }, t(`field.${field.key}`)),
          h('input', {
            id,
            className: 'cannbot-input',
            type: 'number',
            inputMode: 'numeric',
            min: field.min,
            max: field.max,
            step: 1,
            value: raw,
            disabled: !writable || saving,
            'aria-invalid': error !== undefined,
            'aria-describedby': `${id}-hint`,
            onChange: (event) => {
              const next = event.target.value
              setDrafts((current) => ({ ...current, [field.key]: next }))
            },
          }),
          h('span', { id: `${id}-hint`, className: 'cannbot-hint' }, t(`hint.${field.key}`)),
          error === undefined ? null : h('span', { className: 'cannbot-error' }, error),
          user[field.key] === undefined
            ? null
            : h('button', {
              type: 'button',
              className: 'cannbot-button quiet',
              disabled: !writable || saving,
              'aria-label': t('resetField').replace('{field}', () => t(`field.${field.key}`)),
              onClick: () => { void resetField(field.key) },
            }, t('reset')))
      }

      const imageCard = h(Card, {
        title: t('section.image'),
        hint: t('visionHint'),
        actions: user.visionModels === undefined
          ? null
          : h('button', {
            type: 'button',
            className: 'cannbot-button quiet',
            disabled: !writable || saving,
            onClick: () => { void resetVision() },
          }, t('reset')),
      }, h('div', { className: 'cannbot-grid' },
        ...NUMBER_FIELDS.filter((field) => field.section === 'image').map(renderField)))

      const advancedCard = h(Card, {
        title: t('section.advanced'),
      }, h('div', { className: 'cannbot-grid' },
        ...NUMBER_FIELDS.filter((field) => field.section === 'advanced').map(renderField)))

      const header = h('header', { className: 'cannbot-header' },
        h('div', null,
          h('h2', { className: 'cannbot-title' }, t('title')),
          h('p', { className: 'cannbot-intro' }, t('intro'))),
        h('div', { className: 'cannbot-actions' },
          statusBadge,
          h('button', {
            type: 'button',
            className: 'cannbot-button',
            disabled: !writable || saving || !dirty,
            onClick: () => { void save() },
          }, saving ? t('saving') : t('save'))))

      const body = h('div', { className: mode === 'page' ? 'cannbot-page' : 'cannbot-footerBody' },
        h('style', null, CSS),
        header,
        h(Notice, { notice }),
        snapshot.writable !== true ? h('p', { className: 'cannbot-hint' }, t('readOnly')) : null,
        credentialsCard,
        modelsCard,
        imageCard,
        advancedCard,
        h('p', { className: 'cannbot-hint' },
          `${t('version')}: ${statusData?.version ?? '—'} · ${t('docs')}: README.md`))

      if (mode === 'footer') {
        const count = status.kind === 'ready' ? statusData.modelCount ?? 0 : undefined
        return h('details', { className: 'cannbot-footer' },
          h('summary', { className: 'cannbot-summary' },
            h('span', { className: 'cannbot-summaryText' },
              h('span', { className: dotClass(ready ? 'ok' : 'warn'), 'aria-hidden': true }),
              h('strong', null, t('footer.title')),
              h('span', { className: 'cannbot-hint' }, count === undefined ? t('statusUnavailable') : `${t('modelCount')}: ${count}`),
              h('span', { className: 'cannbot-hint' }, t('footer.hint'))),
            h('span', { className: 'cannbot-hint' }, t('footer.expand'))),
          body)
      }
      return body
    }

    /**
     * Register the Settings page and the Models-page footer card. Both use the
     * same form and component; `ctx.slots.inject` is the capability probe, so
     * an older host without either slot simply shows nothing.
     */
    function apply(ctx) {
      try {
        ctx.effect(() => ctx.locale.register(NS, MESSAGES), 'dsh-cannbot: settings copy')
        const t = ctx.locale.bind(NS)
        ctx.inject(['configForms'], (child) => {
          const getForm = (settingsNs) => {
            for (const ns of [settingsNs, SETTINGS_NS, SETTINGS_NS_FALLBACK]) {
              if (typeof ns !== 'string' || ns === '') continue
              const form = child.configForms.get(ns)
              if (form.getSnapshot().status !== 'unavailable') return form
            }
            return child.configForms.get(SETTINGS_NS)
          }
          const form = getForm()
          const register = (name, extra) => child.slots.inject(name, () => child.slots.register({
            name,
            id: NS,
            order: 30,
            locale: NS,
            inject: () => ({ form, getForm, t, mode: name === 'settings.models.footer' ? 'footer' : 'page' }),
            ...extra,
          }, CannbotPanel))
          child.effect(() => {
            const disposers = [
              register('settings.section', { label: () => t('nav') }),
              register('settings.models.footer', {}),
            ]
            return () => {
              for (const dispose of disposers) dispose?.()
            }
          })
        })
      } catch (error) {
        console.error(`[${NS}] settings page failed to register (provider unaffected):`, error)
      }
    }

    return { inject: ['slots', 'locale'], apply }
  },
})
