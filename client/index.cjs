window.__ModuleLoader__.load({
  id: 'dsh-kiro',
  factory(require) {
    const React = require('react')
    const { useCallback, useEffect, useMemo, useState, useSyncExternalStore } = React
    // React 18 exposes the store hook; a host without it renders the snapshot once.
    const useStoreSnapshot = typeof useSyncExternalStore === 'function'
      ? useSyncExternalStore
      : (_subscribe, getSnapshot) => getSnapshot()
    const API = '/kiro/api'
    const NS = 'dsh-kiro'
    const STYLE_ID = 'dsh-kiro-settings-style'
    const TURN_CREDITS_KEY = 'dsh-kiro.showTurnCredits'
    const KIRO_BODY_PATH = 'M398.554 818.914C316.315 1001.03 491.477 1046.74 620.672 940.156C658.687 1059.66 801.052 970.473 852.234 877.795C964.787 673.567 919.318 465.357 907.64 422.374C827.637 129.443 427.623 128.946 358.8 423.865C342.651 475.544 342.402 534.18 333.458 595.051C328.986 625.86 325.507 645.488 313.83 677.785C306.873 696.424 297.68 712.819 282.773 740.645C259.915 783.881 269.604 867.113 387.87 823.883L399.051 818.914H398.554Z'
    const KIRO_LEFT_EYE_PATH = 'M636.123 549.353C603.328 549.353 598.359 510.097 598.359 486.742C598.359 465.623 602.086 448.977 609.293 438.293C615.504 428.852 624.697 424.131 636.123 424.131C647.555 424.131 657.492 428.852 664.447 438.541C672.398 449.474 676.623 466.12 676.623 486.742C676.623 525.998 661.471 549.353 636.375 549.353H636.123Z'
    const KIRO_RIGHT_EYE_PATH = 'M771.24 549.353C738.445 549.353 733.477 510.097 733.477 486.742C733.477 465.623 737.203 448.977 744.41 438.293C750.621 428.852 759.814 424.131 771.24 424.131C782.672 424.131 792.609 428.852 799.564 438.541C807.516 449.474 811.74 466.12 811.74 486.742C811.74 525.998 796.588 549.353 771.492 549.353H771.24Z'

    const en = {
      title: 'Kiro',
      description: 'Connect a Kiro account, keep its token refreshed, and discover the models available to it.',
      account: 'Account',
      accounts: 'Accounts',
      addAccount: 'Add account',
      useAccount: 'Use',
      reconnect: 'Sign in again',
      removeAccount: 'Remove',
      removeAccountConfirm: 'Remove this account from dsh-kiro?',
      activeAccount: 'Active',
      accountReady: 'Ready',
      accountNeedsRefresh: 'Refreshes on next use',
      accountNeedsLogin: 'Needs sign-in',
      accountsHint: 'Changing the active account affects all sessions. Checking a balance does not switch accounts.',
      editLabel: 'Rename',
      labelInput: 'Account label',
      saveLabel: 'Save',
      cancelLabel: 'Cancel',
      labelInvalid: 'Use 1–320 characters without control characters.',
      labelConflict: 'Accounts changed. Cancel and reopen Rename to review the current label.',
      labelError: 'Could not save this label. Try again or reopen settings.',
      labelSaved: 'Label saved',
      editRemoved: 'Editing stopped because the account was removed.',
      checkBalance: 'Check balance',
      refreshBalance: 'Refresh balance',
      hideBalance: 'Hide balance',
      balanceFailed: 'Could not read this balance. Retry or sign in again.',
      balanceEmpty: 'No quota breakdown was provided.',
      balanceUnknown: 'Reset date unavailable',
      balanceLeft: '{amount} left ({percent}%)',
      expiresOn: 'Expires',
      signOutAll: 'Sign out all',
      signedOut: 'Not signed in',
      managed: 'Managed by dsh-kiro',
      external: 'Using Kiro IDE / CLI sign-in',
      connectKiro: 'Sign in',
      connectManaged: 'Sign in with dsh-kiro',
      externalHint: 'Kiro IDE / CLI owns this credential, so dsh-kiro never modifies or deletes it — which is also why Sign out cannot remove it. Sign in above to store a credential this plugin manages and refreshes itself; it takes precedence over the Kiro one.',
      connectTitle: 'Connect Kiro',
      chooseMethod: 'Choose how you want to connect your Kiro account.',
      recommended: 'Recommended',
      builderDesc: 'Best for most users. Sign in with a free AWS Builder ID.',
      idcDesc: 'Use your organization’s AWS IAM Identity Center.',
      googleDesc: 'Get a one-time code and sign in on app.kiro.dev with Google.',
      githubDesc: 'Get a one-time code and sign in on app.kiro.dev with GitHub.',
      refreshDesc: 'Paste an existing refresh token from Kiro IDE.',
      apiDesc: 'Use a long-lived Kiro or CodeWhisperer API key.',
      externalDesc: 'Import CLIProxyAPI Microsoft external-IdP JSON.',
      back: 'Back',
      close: 'Close',
      openBrowser: 'Open browser',
      authorizationUrl: 'Authorization URL',
      copy: 'Copy',
      copied: 'Copied',
      method: 'Login method',
      builderId: 'AWS Builder ID',
      idc: 'IAM Identity Center',
      google: 'Google',
      github: 'GitHub',
      refreshToken: 'Refresh token',
      credentialSource: 'Credential source',
      credentialSourceAuto: 'Detect automatically',
      credentialSourceKiro: 'Kiro refresh token',
      apiKey: 'Kiro API key',
      externalIdp: 'Microsoft external IdP JSON',
      startUrl: 'Identity Center start URL',
      region: 'AWS region (optional)',
      profileArn: 'Profile ARN (optional)',
      clientId: 'OIDC client ID (optional)',
      clientSecret: 'OIDC client secret (optional)',
      credentialJson: 'CLIProxyAPI-compatible credential JSON',
      login: 'Continue',
      import: 'Import credentials',
      signingIn: 'Working…',
      logout: 'Sign out',
      usage: 'Usage',
      refreshUsage: 'Refresh usage',
      refreshingUsage: 'Refreshing…',
      quotaUnlimited: 'no limit',
      quotaLeft: '{percent}% left',
      quotaTitle: 'Kiro usage',
      alertEnabled: 'Low balance alerts',
      alertNote: 'In this browser, highlight the lowest remaining percentage. This never switches accounts.',
      alertLow: 'Low',
      alertCritical: 'Critical',
      alertInvalid: 'Use whole percentages: 1 ≤ critical < low ≤ 100.',
      alertReset: 'Restore defaults',
      alertSaved: 'Saved in this browser',
      alertTemporary: 'Storage is unavailable. Changes apply only until this page reloads.',
      alertBelow: 'Below',
      verified: 'Credential verified',
      verifiedModels: 'models available',
      savedCredential: 'Credentials saved',
      used: 'used',
      remaining: 'remaining',
      unlimited: 'unlimited',
      resets: 'Resets',
      updated: 'Updated',
      models: 'Model selector',
      searchModels: 'Search by model name or ID',
      modelFamily: 'Model family',
      allFamilies: 'All families',
      otherFamily: 'Other',
      allRates: 'All multipliers',
      unknownRate: 'Not listed',
      onlyStars: 'Favorites only',
      starModel: 'Favorite {model}',
      unstarModel: 'Remove {model} from favorites',
      starHint: 'Stars pin models here without enabling them.',
      clearFilters: 'Clear filters',
      matched: '{count} shown',
      enableShown: 'Enable shown',
      disableShown: 'Disable shown',
      emptyStars: 'No favorites in this catalog. Clear filters and star a model to pin it here.',
      noMatches: 'No models match these filters.',
      modelSaveFailed: 'Could not save this change. Try again or use “Discover models”.',
      modelRefreshFailed: 'Could not refresh. The previous list is still available. Try “Discover models” again.',
      starred: 'Added {model} to favorites',
      unstarred: 'Removed {model} from favorites',
      catalogEnabled: 'Enabled overall',
      refresh: 'Discover models',
      refreshing: 'Discovering…',
      selectAll: 'Select all',
      deselectAll: 'Deselect all',
      saving: 'Saving…',
      apply: 'Apply',
      maxContext: 'Max context',
      maxContextAuto: 'follow each model',
      maxContextHint: 'Tokens of context Kiro may fill before the Harness condenses the conversation. Empty follows each model (1,000,000); lower spends fewer tokens per turn.',
      maxContextInvalid: 'Enter a whole number of tokens, or leave it empty.',
      configured: 'Configured fallback catalog',
      live: 'Live account catalog',
      noModels: 'No models are available yet.',
      code: 'Device code',
      pending: 'Complete authorization in the browser. This page will update automatically.',
      authMethod: 'Method',
      profile: 'Profile',
      reasoning: 'Reasoning',
      default: 'default',
      context: 'Context',
      output: 'Max output',
      rate: 'rate',
      turnCredits: 'credits',
      turnCreditsTitle: 'Kiro credits used in this turn ({calls} model calls)',
      turnCreditsSingleTitle: 'Kiro credits used in this turn',
      sessionCredits: 'Session total as of {time}: {credits} credits (including auxiliary tasks)',
      showTurnCredits: 'Show credits per turn',
      showTurnCreditsHint: 'Select the amount in the reply toolbar to see this turn and the session total, including auxiliary tasks.',
      turnDuration: 'Combined request time',
      turnChat: 'Chat only',
      turnOpen: 'Show Kiro usage',
      statsHistoryAccount: 'Past account',
      statsKiroAccount: 'Local Kiro sign-in (IDE/CLI)',
      statsManagedAccount: 'Local DSH sign-in',
      statsUnassigned: 'Unassigned history',
      statsPeriodSummary: 'Period totals',
      statsTitle: 'Credit usage',
      statsHint: 'Local Kiro activity across all accounts. This is not your plan balance.',
      statsLegacy: 'Some older calls ({calls}) lack attribution or request details.',
      statsPeriod: 'Time range',
      statsToday: 'Today',
      statsWeek: 'This week',
      statsMonth: 'This month',
      stats7d: 'Last 7 days',
      stats30d: 'Last 30 days',
      statsAll: 'All time',
      statsRefresh: 'Refresh stats',
      statsLoading: 'Loading credit usage…',
      statsError: 'Could not load local usage. Refresh stats to try again.',
      statsEmpty: 'No Kiro calls recorded for this period.',
      statsCredits: 'Credits',
      statsCalls: 'Model calls',
      statsCount: 'Calls',
      statsAverage: 'Credits / call',
      statsShare: 'Share',
      statsTrend: 'Daily credits',
      statsGroup: 'Group usage by',
      statsModel: 'Model',
      statsSession: 'Session',
      statsCurrent: 'Current',
      statsPurpose: 'Purpose',
      statsChat: 'Chat',
      statsAuxiliary: 'Auxiliary',
      statsSessionTitle: 'Session title generation',
      statsCompaction: 'Context compaction',
      statsTranslation: 'Translation',
      statsTimeline: 'Timeline report',
      statsReview: 'Auto review',
      statsOther: 'Other auxiliary task',
      statsDetails: 'Call details',
      statsDetailsLoading: 'Loading calls…',
      statsDetailsError: 'Could not load call details.',
      statsDetailsRetry: 'Retry',
      statsPrevious: 'Previous',
      statsNext: 'Next',
      statsTime: 'Recorded at',
      statsTurn: 'Turn',
      statsStep: 'Step',
      statsInput: 'Input tokens',
      statsOutput: 'Output tokens',
      statsEstimate: '≈ Estimated tokens',
      statsDuration: 'Duration',
      statsOutcome: 'Finish reason',
      statsStop: 'Completed',
      statsTools: 'Tool call',
      statsMaxTokens: 'Token limit',
      statsAborted: 'Cancelled',
      statsInterrupted: 'Interrupted',
      statsFailed: 'Error',
      statsUnknown: 'Unknown',
      statsMore: 'Show more ({count} remaining)',
    }
    const zh = {
      title: 'Kiro',
      description: '连接 Kiro 账号、自动刷新令牌，并发现此账号可用的模型。',
      account: '账号',
      accounts: '账号列表',
      addAccount: '添加账号',
      useAccount: '使用',
      reconnect: '重新登录',
      removeAccount: '移除',
      removeAccountConfirm: '确定要从 dsh-kiro 移除此账号吗？',
      activeAccount: '当前',
      accountReady: '可用',
      accountNeedsRefresh: '下次使用时刷新',
      accountNeedsLogin: '需要登录',
      accountsHint: '切换当前账号会影响所有会话。查看余额不会切换账号。',
      editLabel: '改备注',
      labelInput: '账号备注',
      saveLabel: '保存',
      cancelLabel: '取消',
      labelInvalid: '请输入 1 到 320 个字符，不能包含控制字符。',
      labelConflict: '账号列表已更改。请取消编辑，重新打开备注并确认最新内容。',
      labelError: '备注未保存，请重试或重新打开设置。',
      labelSaved: '备注已保存',
      editRemoved: '账号已被移除，已结束备注编辑。',
      checkBalance: '查看余额',
      refreshBalance: '刷新余额',
      hideBalance: '收起余额',
      balanceFailed: '未能读取此账号的余额，请重试或重新登录。',
      balanceEmpty: '服务端未提供额度明细。',
      balanceUnknown: '未提供重置时间',
      balanceLeft: '剩余 {amount}（{percent}%）',
      expiresOn: '到期时间',
      signOutAll: '退出所有账号',
      signedOut: '未登录',
      managed: '由 dsh-kiro 管理',
      external: '正在使用 Kiro IDE / CLI 登录',
      connectKiro: '登录',
      connectManaged: '使用 dsh-kiro 登录',
      externalHint: '该凭据由 Kiro IDE / CLI 拥有，dsh-kiro 不会修改或删除它——这也是「退出」无法移除它的原因。可点击上方登录，改用由本插件管理并自动刷新的凭据，它的优先级高于 Kiro 的凭据。',
      connectTitle: '连接 Kiro',
      chooseMethod: '请选择连接 Kiro 账号的方式。',
      recommended: '推荐',
      builderDesc: '适合大多数用户，使用免费的 AWS Builder ID 登录。',
      idcDesc: '使用组织提供的 AWS IAM Identity Center。',
      googleDesc: '获取一次性验证码，然后在 app.kiro.dev 使用 Google 登录。',
      githubDesc: '获取一次性验证码，然后在 app.kiro.dev 使用 GitHub 登录。',
      refreshDesc: '粘贴 Kiro IDE 中已有的 refresh token。',
      apiDesc: '使用长期有效的 Kiro 或 CodeWhisperer API key。',
      externalDesc: '导入 CLIProxyAPI Microsoft external-IdP JSON。',
      back: '返回',
      close: '关闭',
      openBrowser: '打开浏览器',
      authorizationUrl: '授权 URL',
      copy: '复制',
      copied: '已复制',
      method: '登录方式',
      builderId: 'AWS Builder ID',
      idc: 'IAM Identity Center',
      google: 'Google',
      github: 'GitHub',
      refreshToken: '刷新令牌',
      credentialSource: '凭据来源',
      credentialSourceAuto: '自动判断',
      credentialSourceKiro: 'Kiro 刷新令牌',
      apiKey: 'Kiro API 密钥',
      externalIdp: 'Microsoft 外部 IdP JSON',
      startUrl: 'Identity Center 起始 URL',
      region: 'AWS 区域（可选）',
      profileArn: 'Profile ARN（可选）',
      clientId: 'OIDC 客户端 ID（可选）',
      clientSecret: 'OIDC 客户端密钥（可选）',
      credentialJson: '兼容 CLIProxyAPI 的凭据 JSON',
      login: '继续',
      import: '导入凭据',
      signingIn: '处理中…',
      logout: '退出',
      usage: '使用量',
      refreshUsage: '刷新使用量',
      refreshingUsage: '刷新中…',
      quotaUnlimited: '无限制',
      quotaLeft: '剩余 {percent}%',
      quotaTitle: 'Kiro 用量',
      alertEnabled: '低额度预警',
      alertNote: '按各项额度中最低的剩余比例提醒，仅在当前浏览器生效，不自动切换账号。',
      alertLow: '偏低',
      alertCritical: '紧急',
      alertInvalid: '请输入整数百分比：1 ≤ 紧急阈值 < 偏低阈值 ≤ 100。',
      alertReset: '恢复默认',
      alertSaved: '已保存到当前浏览器',
      alertTemporary: '本地存储不可用，本次设置仅在刷新页面前有效。',
      alertBelow: '低于',
      verified: '凭据已验证',
      verifiedModels: '个模型可用',
      savedCredential: '凭据已保存',
      used: '已使用',
      remaining: '剩余',
      unlimited: '无上限',
      resets: '重置时间',
      updated: '更新时间',
      models: '模型选择器',
      searchModels: '搜索模型名称或 ID',
      modelFamily: '模型系列',
      allFamilies: '全部系列',
      otherFamily: '其他',
      allRates: '全部倍率',
      unknownRate: '未标注倍率',
      onlyStars: '仅看收藏',
      starModel: '收藏 {model}',
      unstarModel: '取消收藏 {model}',
      starHint: '星标只在此列表置顶，不会启用模型。',
      clearFilters: '清除筛选',
      matched: '显示 {count} 个',
      enableShown: '启用筛选结果',
      disableShown: '停用筛选结果',
      emptyStars: '当前目录还没有收藏。清除筛选后，点击模型旁的星标即可收藏。',
      noMatches: '没有符合条件的模型。',
      modelSaveFailed: '修改未保存。请重试，或点击「发现模型」更新列表。',
      modelRefreshFailed: '刷新失败，已保留原列表。请稍后再次点击「发现模型」。',
      starred: '已收藏 {model}',
      unstarred: '已取消收藏 {model}',
      catalogEnabled: '全目录已启用',
      refresh: '发现模型',
      refreshing: '发现中…',
      selectAll: '全选',
      deselectAll: '取消全选',
      saving: '保存中…',
      apply: '应用',
      maxContext: '最大上下文',
      maxContextAuto: '跟随各模型',
      maxContextHint: 'Kiro 在 Harness 压缩对话前可填充的上下文 token 数。留空则跟随各模型（1,000,000）；数值越低，每轮消耗的 token 越少。',
      maxContextInvalid: '请输入整数 token 数，或留空。',
      configured: '配置的后备模型目录',
      live: '账号实时模型目录',
      noModels: '尚无可用模型。',
      code: '设备验证码',
      pending: '请在浏览器中完成授权，本页面会自动更新。',
      authMethod: '方式',
      profile: 'Profile',
      reasoning: '推理',
      default: '默认',
      context: '上下文',
      output: '最大输出',
      rate: '倍率',
      turnCredits: '额度',
      turnCreditsTitle: '本轮消耗的 Kiro 额度（{calls} 次模型调用）',
      turnCreditsSingleTitle: '本轮消耗的 Kiro 额度',
      sessionCredits: '截至 {time}，本会话累计 {credits} 额度（含辅助任务）',
      showTurnCredits: '显示每轮消耗额度',
      showTurnCreditsHint: '点击回复操作栏的额度，查看本轮对话消耗与会话累计（含辅助任务）。',
      turnDuration: '请求累计耗时',
      turnChat: '本轮对话',
      turnOpen: '查看 Kiro 用量',
      statsHistoryAccount: '历史账号',
      statsKiroAccount: 'Kiro 本机登录（IDE/CLI）',
      statsManagedAccount: 'DSH 本地登录',
      statsUnassigned: '历史未归属',
      statsPeriodSummary: '所选周期汇总',
      statsTitle: '用量统计',
      statsHint: '汇总本机所有账号的 Kiro 调用记录，不代表套餐余额。',
      statsLegacy: '有 {calls} 次旧版调用缺少部分归属或请求信息。',
      statsPeriod: '统计周期',
      statsToday: '今日',
      statsWeek: '本周',
      statsMonth: '本月',
      stats7d: '近 7 天',
      stats30d: '近 30 天',
      statsAll: '全部',
      statsRefresh: '刷新统计',
      statsLoading: '正在读取本地用量…',
      statsError: '无法读取本地用量，请刷新统计后重试。',
      statsEmpty: '此时段暂无 Kiro 调用记录。',
      statsCredits: '消耗额度',
      statsCalls: '模型调用次数',
      statsCount: '次数',
      statsAverage: '次均消耗',
      statsShare: '占比',
      statsTrend: '每日消耗',
      statsGroup: '统计维度',
      statsModel: '模型',
      statsSession: '会话',
      statsCurrent: '当前',
      statsPurpose: '用途',
      statsChat: '对话生成',
      statsAuxiliary: '辅助任务',
      statsSessionTitle: '生成会话标题',
      statsCompaction: '上下文压缩',
      statsTranslation: '翻译',
      statsTimeline: '时间线报告',
      statsReview: '自动审查',
      statsOther: '其他辅助任务',
      statsDetails: '调用明细',
      statsDetailsLoading: '正在读取调用明细…',
      statsDetailsError: '无法读取调用明细。',
      statsDetailsRetry: '重试',
      statsPrevious: '上一页',
      statsNext: '下一页',
      statsTime: '记录时间',
      statsTurn: '轮次',
      statsStep: '步骤',
      statsInput: '输入 Token',
      statsOutput: '输出 Token',
      statsEstimate: '≈ 表示 Token 数为估算值',
      statsDuration: '请求耗时',
      statsOutcome: '结束原因',
      statsStop: '正常结束',
      statsTools: '调用工具',
      statsMaxTokens: '达到 Token 上限',
      statsAborted: '已取消',
      statsInterrupted: '请求中断',
      statsFailed: '请求失败',
      statsUnknown: '未知',
      statsMore: '显示更多（剩余 {count} 项）',
    }

    function translator(ctx, ns = NS) {
      const bound = ctx.locale && typeof ctx.locale.bind === 'function' ? ctx.locale.bind(ns) : undefined
      return (key) => {
        if (bound) {
          const value = bound(key)
          if (value && value !== key && value !== `${ns}.${key}`) return value
        }
        const active = ctx.locale && typeof ctx.locale.getLocale === 'function'
          ? ctx.locale.getLocale()?.active
          : navigator.language
        const dictionary = active && active.startsWith('zh') ? zh : en
        return dictionary[key] || en[key] || key
      }
    }

    /**
     * Replace the settings-nav glyph for this plugin's section with the official
     * Kiro mark.
     *
     * The settings shell picks nav icons from a fixed table keyed by section id
     * and exposes no icon seat to registrants, so the glyph can only be adjusted
     * in the DOM. Returns whether the icon is now in place, which is what lets
     * the observer below stop working instead of scanning forever.
     */
    function patchNavIcon() {
      let installed = false
      for (const span of document.querySelectorAll('span')) {
        if (!span.textContent || span.textContent.trim() !== 'Kiro') continue
        const button = span.closest('button')
        const svg = button && button.querySelector('svg')
        if (!svg) continue
        const body = svg.querySelector('path')
        if (svg.getAttribute('viewBox') === '0 0 1200 1200'
          && body && body.getAttribute('d') === KIRO_BODY_PATH) {
          installed = true
          continue
        }
        svg.setAttribute('viewBox', '0 0 1200 1200')
        svg.setAttribute('width', '16')
        svg.setAttribute('height', '16')
        svg.setAttribute('fill', 'none')
        svg.innerHTML = `<rect width="1200" height="1200" rx="260" fill="#9046FF"/><path d="${KIRO_BODY_PATH}" fill="white"/><path d="${KIRO_LEFT_EYE_PATH}" fill="black"/><path d="${KIRO_RIGHT_EYE_PATH}" fill="black"/>`
        installed = true
      }
      return installed
    }

    /** The nav element holding this plugin's settings row, when it is mounted. */
    function navContainer() {
      for (const span of document.querySelectorAll('span')) {
        if (!span.textContent || span.textContent.trim() !== 'Kiro') continue
        const button = span.closest('button')
        const nav = button && button.closest('nav')
        if (nav) return nav
      }
      return undefined
    }

    /**
     * Keep the nav icon patched for as long as this plugin is loaded, without
     * polling and without watching the whole document forever.
     *
     * Two observation scopes: the app root while the settings panel is closed
     * (the panel mounts and unmounts, so its arrival has to be noticed
     * somewhere), then the panel's own `nav` once the row exists. Re-arming the
     * wide scope happens only when that nav leaves the document.
     * @returns a disposer that stops all observation.
     */
    function installNavIcon() {
      const root = document.getElementById('root') || document.body || document.documentElement
      let observer
      let scope
      let scheduled = false
      let disposed = false

      const observe = (target) => {
        if (disposed || !target || target === scope) return
        if (observer) observer.disconnect()
        scope = target
        observer = new MutationObserver(schedule)
        observer.observe(target, { childList: true, subtree: true })
      }

      const apply = () => {
        scheduled = false
        if (disposed) return
        const installed = patchNavIcon()
        const nav = navContainer()
        // Narrow to the nav once it exists; widen again if it goes away, so a
        // reopened panel is still picked up.
        observe(installed && nav ? nav : root)
      }

      function schedule() {
        if (disposed || scheduled) return
        scheduled = true
        const defer = typeof window.requestAnimationFrame === 'function'
          ? window.requestAnimationFrame
          : (callback) => window.setTimeout(callback, 0)
        defer(apply)
      }

      apply()
      return () => {
        disposed = true
        if (observer) observer.disconnect()
        observer = undefined
        scope = undefined
      }
    }

    async function api(path, options) {
      const response = await fetch(`${API}${path}`, {
        headers: { 'content-type': 'application/json' },
        ...options,
      })
      const body = await response.json()
      if (!response.ok || !body.ok) throw new Error(body.error || `HTTP ${response.status}`)
      return body.value
    }

    function installStyle() {
      let style = document.getElementById(STYLE_ID)
      const created = !style
      if (!style) {
        style = document.createElement('style')
        style.id = STYLE_ID
      }
      style.textContent = `
.dshk-wrap{box-sizing:border-box;width:100%;max-width:820px;padding:0 0 28px;color:#111827}
.dshk-title{display:flex;align-items:center;gap:10px;margin:0;font-size:21px;font-weight:750}
.dshk-logo{display:block;width:28px;height:28px;flex:none}
.dshk-desc{margin:8px 0 18px;color:#6b7280;font-size:13px;line-height:20px}
.dshk-card{margin:0 0 14px;padding:16px;border:1px solid #e5e7eb;border-radius:13px;background:#fff}
.dshk-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.dshk-heading{font-size:15px;font-weight:700}
.dshk-actions{display:flex;gap:8px;flex-wrap:wrap}
.dshk-btn{padding:7px 12px;border:1px solid #d1d5db;border-radius:9px;background:white;color:#111827;font-size:13px;text-decoration:none;cursor:pointer}
.dshk-btn:hover{background:#f9fafb}.dshk-btn:disabled{cursor:not-allowed;opacity:.55}
.dshk-primary{border-color:#4f46e5;background:#4f46e5;color:white}.dshk-primary:hover{background:#4338ca}
.dshk-status{display:flex;align-items:center;gap:9px;padding:11px 12px;border-radius:10px;background:#f9fafb;color:#4b5563;font-size:13px}
.dshk-dot{width:9px;height:9px;border-radius:50%;background:#9ca3af}.dshk-dot-on{background:#10b981}
.dshk-code{margin-top:10px;padding:11px 12px;border:1px solid #c7d2fe;border-radius:10px;background:#eef2ff;color:#3730a3;font-size:13px}
.dshk-code strong{display:inline-block;margin-left:8px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:15px;letter-spacing:.08em}
.dshk-meta{margin-top:8px;color:#6b7280;font-size:12px}
.dshk-form{display:grid;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid #eef0f3}.dshk-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.dshk-field{display:grid;gap:5px;color:#4b5563;font-size:12px}.dshk-field-wide{grid-column:1/-1}
.dshk-input{box-sizing:border-box;width:100%;min-width:0;padding:8px 10px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#111827;font:inherit;font-size:13px}
textarea.dshk-input{min-height:78px;resize:vertical;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
.dshk-details{overflow-wrap:anywhere}
.dshk-overlay{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:20px;background:rgba(15,23,42,.58);backdrop-filter:blur(3px)}
.dshk-modal{box-sizing:border-box;width:min(640px,100%);max-height:min(760px,calc(100vh - 40px));overflow:auto;border:1px solid #e5e7eb;border-radius:16px;background:#fff;box-shadow:0 24px 70px rgba(15,23,42,.3)}
.dshk-modal-head{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px;border-bottom:1px solid #eef0f3;background:inherit}
.dshk-modal-title{display:flex;align-items:center;gap:9px;font-size:17px;font-weight:750}.dshk-modal-title .dshk-logo{width:25px;height:25px}
.dshk-close{display:grid;place-items:center;width:30px;height:30px;padding:0;border:0;border-radius:8px;background:transparent;color:#64748b;font-size:22px;line-height:1;cursor:pointer}.dshk-close:hover{background:#f1f5f9}
.dshk-modal-body{padding:18px}.dshk-chooser-copy{margin:0 0 14px;color:#6b7280;font-size:13px}
.dshk-methods{display:grid;gap:9px}.dshk-method{display:flex;align-items:flex-start;gap:12px;width:100%;padding:13px;border:1px solid #e2e8f0;border-radius:11px;background:#fff;color:inherit;text-align:left;cursor:pointer;transition:border-color .15s,background .15s,transform .15s}
.dshk-method:hover{transform:translateY(-1px);border-color:#a78bfa;background:#faf8ff}.dshk-method:disabled{cursor:not-allowed;opacity:.55;transform:none}
.dshk-method-icon{display:grid;place-items:center;flex:none;width:38px;height:38px;border-radius:10px;background:#f3e8ff;color:#6d28d9;font-size:11px;font-weight:800;letter-spacing:.02em}
.dshk-method-main{min-width:0;flex:1}.dshk-method-title{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:700}.dshk-method-desc{margin-top:3px;color:#6b7280;font-size:12px;line-height:17px}.dshk-chevron{align-self:center;color:#94a3b8;font-size:20px}
.dshk-badge{padding:2px 6px;border-radius:999px;background:#ede9fe;color:#6d28d9;font-size:9px;font-weight:750;text-transform:uppercase;letter-spacing:.04em}
.dshk-step-head{display:flex;align-items:center;gap:9px;margin-bottom:14px}.dshk-back{padding:5px 8px}.dshk-step-title{font-size:15px;font-weight:700}.dshk-working{padding:38px 12px;text-align:center;color:#6b7280;font-size:13px}
.dshk-auth-url{display:grid;gap:6px;margin-top:12px}.dshk-auth-url-label{color:#6b7280;font-size:11px;font-weight:650}.dshk-auth-url-row{display:flex;align-items:stretch;gap:7px}.dshk-auth-url-row .dshk-input{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px}.dshk-auth-url-row .dshk-btn{flex:none}
.dshk-plan{display:inline-flex;margin-left:auto;padding:3px 8px;border-radius:999px;background:#ede9fe;color:#6d28d9;font-size:10px;font-weight:750}
.dshk-quota{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border:1px solid #e5e7eb;border-radius:999px;background:#f9fafb;color:#4b5563;font-size:11px;font-weight:600;line-height:1.5;cursor:pointer;white-space:nowrap}
.dshk-quota:hover{background:#f3f4f6}.dshk-quota:disabled{cursor:progress;opacity:.6}
.dshk-quota-dot{width:6px;height:6px;flex:none;border-radius:50%;background:#10b981}
.dshk-quota-low .dshk-quota-dot{background:var(--dsw-alias-state-warn-primary)}.dshk-quota-critical .dshk-quota-dot{background:var(--dsw-alias-state-error-primary)}
.dshk-alerts{display:grid;gap:8px;margin-top:14px;border-top:1px solid var(--dsw-alias-border-l1);padding-top:12px;font-size:12px;color:var(--dsw-alias-label-primary)}.dshk-alerts label,.dshk-alert-fields{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.dshk-alert-fields{gap:8px 12px}.dshk-alert-fields .dshk-input{width:65px;min-width:0;padding:6px}.dshk-alerts small{font-size:11px;color:var(--dsw-alias-label-secondary)}.dshk-alerts [role=alert],.dshk-warn-critical{color:var(--dsw-alias-state-error-primary)}.dshk-warn-low{color:var(--dsw-alias-state-warn-primary)}.dshk-warn-critical,.dshk-warn-low{font-size:12px;font-weight:600}.dshk-alerts :focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dshk-usage{display:grid;gap:11px;margin-top:13px;padding-top:13px;border-top:1px solid #eef0f3}.dshk-usage-row{display:grid;gap:6px}.dshk-usage-top{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:12px}.dshk-usage-name{font-weight:650}.dshk-usage-metric{color:#64748b;text-align:right}.dshk-bar{height:6px;overflow:hidden;border-radius:999px;background:#eef0f3}.dshk-fill{height:100%;border-radius:inherit;background:linear-gradient(90deg,#8b5cf6,#6366f1)}.dshk-usage-foot{display:flex;justify-content:space-between;gap:12px;color:#94a3b8;font-size:10px}
.dshk-context{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px solid #eef0f3}
.dshk-context-label{font-size:12px;font-weight:650;color:#4b5563}
.dshk-context-input{width:112px}
.dshk-context-hint{flex:1;min-width:190px;color:#94a3b8;font-size:11px;line-height:1.5}
.dshk-model-tools{display:flex;align-items:center;gap:9px;flex-wrap:wrap}.dshk-link-btn{padding:0;border:0;background:transparent;color:#6d28d9;font:inherit;font-size:11px;cursor:pointer}.dshk-link-btn:hover{text-decoration:underline}.dshk-link-btn:disabled{cursor:not-allowed;opacity:.5}.dshk-selected-count{color:#94a3b8;font-size:11px}
.dshk-list{display:grid;gap:5px}.dshk-model{display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border:1px solid #eef0f3;border-radius:9px;background:#fcfcfd;cursor:pointer}.dshk-model:hover{border-color:#c4b5fd;background:#faf8ff}.dshk-model-off{opacity:.68}.dshk-check{width:15px;height:15px;margin:2px 0 0;accent-color:#7c3aed;flex:none}.dshk-model-text{display:grid;min-width:0;gap:2px}.dshk-model-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.dshk-model-name{font-size:13px;font-weight:650}.dshk-rate{display:inline-flex;align-items:center;padding:1px 6px;border-radius:999px;background:#ede9fe;color:#6d28d9;font-size:10.5px;font-weight:750;font-variant-numeric:tabular-nums;line-height:1.4}.dshk-model-sub{overflow:hidden;color:#6b7280;font-size:10.5px;line-height:15px;text-overflow:ellipsis;white-space:nowrap}
.dshk-pref{display:flex;align-items:flex-start;gap:9px;margin-top:11px;padding-top:11px;border-top:1px solid #eef0f3;cursor:pointer}.dshk-pref-text{display:grid;gap:2px}.dshk-pref-title{font-size:12.5px;font-weight:650}.dshk-pref-hint{color:#94a3b8;font-size:11px;line-height:1.45}
.dshk-browser{--ink:var(--dsw-alias-label-primary);--mute:var(--dsw-alias-label-secondary);--line:var(--dsw-alias-border-l1);--base:var(--dsw-alias-bg-layer-1);--wash:var(--dsw-alias-bg-layer-2);--accent:var(--dsw-alias-brand-primary);display:grid;grid-template-columns:minmax(0,1fr);gap:9px;margin-top:14px;color:var(--ink);font-size:12px}
.dshk-model-filters{display:flex;flex-wrap:wrap;gap:6px}.dshk-model-filters :is(input,select,button){min-width:0;max-width:100%;box-sizing:border-box;border:1px solid var(--line);background:var(--base);color:var(--ink);border-radius:8px;padding:6px 8px;font:inherit;min-height:32px}.dshk-model-filters input{flex:2 1 165px}.dshk-model-filters input::placeholder{color:var(--mute)}.dshk-model-filters select{flex:1 1 100px;cursor:pointer}.dshk-model-filters button{flex:1 0 auto;cursor:pointer}
.dshk-browser :is(input,button,select):focus-visible{outline:2px solid var(--accent);outline-offset:2px}.dshk-browser .dshk-link-btn{color:var(--ink);font-size:12px}.dshk-browser .dshk-link-btn:disabled{color:var(--mute);opacity:.6}.dshk-browser .dshk-selected-count{margin-inline-start:auto;font-size:12px;color:var(--mute);font-variant-numeric:tabular-nums}
.dshk-browser .dshk-model{padding:0;align-items:center;gap:4px;background:var(--base);border-color:var(--line);cursor:default;color:var(--ink)}.dshk-browser .dshk-model:hover,.dshk-model-filters button:hover,.dshk-model-filters [aria-pressed=true]{background:var(--wash);border-color:var(--accent)}.dshk-browser label{display:flex;align-items:flex-start;min-width:0;gap:10px;padding:9px 0 9px 10px;flex:1;cursor:pointer}.dshk-browser .dshk-model-name{overflow-wrap:anywhere}.dshk-browser .dshk-check{accent-color:var(--accent)}.dshk-browser .dshk-rate{background:var(--wash);color:var(--ink)}
.dshk-browser :is(.dshk-model-sub,.dshk-empty,.dshk-model-note){color:var(--mute)}.dshk-model-note{font-size:11px}.dshk-model-star{flex:none;margin-inline-end:5px;display:grid;place-items:center;border:none;border-radius:7px;background:transparent;color:var(--mute);width:32px;height:32px;cursor:pointer}.dshk-model-star:hover{background:var(--wash);color:var(--ink)}.dshk-model-star[aria-pressed=true]{color:var(--accent)}
.dshk-browser .dshk-link-btn{min-height:30px;padding:3px 4px}.dshk-model-star[aria-disabled=true]{cursor:wait}.dshk-model-alert{color:var(--dsw-alias-state-error-primary);font-size:12px;margin-top:8px;overflow-wrap:anywhere}
.dshk-turn-anchor{position:absolute;width:1px;height:1px;pointer-events:none}
.dshk-turn-credits{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;padding:3px 5px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-variant-numeric:tabular-nums;line-height:1.5;cursor:pointer}
.dshk-turn-credits[aria-expanded=true],.dshk-turn-credits:hover{background:var(--dsw-alias-bg-layer-2)}
.dshk-turn-info{position:fixed;inset:auto;margin:0;box-sizing:border-box;width:min(282px,calc(100vw - 24px));max-height:min(320px,45vh);overflow:auto;padding:14px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1.55;text-align:start;white-space:normal;font-variant-numeric:tabular-nums}
.dshk-turn-info dl{display:grid;grid-template-columns:1fr auto;gap:6px 12px;margin:0}.dshk-turn-info dd{margin:0;text-align:end;font-weight:600}.dshk-turn-info dt,.dshk-turn-info p{color:var(--dsw-alias-label-secondary)}.dshk-turn-info p{margin:10px 0 0;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l1)}
.dshk-turn-credits:hover{color:var(--dsw-alias-label-primary)}.dshk-turn-credits:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dshk-stats{--ink:var(--dsw-alias-label-primary);--muted:var(--dsw-alias-label-secondary);--line:var(--dsw-alias-border-l1);--accent:var(--dsw-alias-brand-primary);--surface:var(--dsw-alias-bg-layer-1);--wash:var(--dsw-alias-bg-layer-2);display:grid;grid-template-columns:minmax(0,1fr);gap:12px;margin:0 0 14px;padding:16px;border:1px solid var(--line);border-radius:13px;background:var(--surface);color:var(--ink);font-size:12px;font-variant-numeric:tabular-nums;line-height:1.5}
.dshk-stats header,.dshk-stats-tools,.dshk-stats-labels,.dshk-stats-pages{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.dshk-stats h3,.dshk-stats p{margin:0}.dshk-stats h3{font-size:15px;font-weight:700}.dshk-stats p,.dshk-stats-labels{color:var(--muted)}
.dshk-stats button{border:0;border-radius:6px;background:transparent;padding:5px 9px;color:var(--muted);font:inherit;cursor:pointer}
.dshk-stats button:hover{color:var(--ink);background:var(--wash)}.dshk-stats button:focus-visible{outline:2px solid var(--accent);outline-offset:1px}.dshk-stats button:disabled{opacity:.55;cursor:progress}
.dshk-stats .dshk-stats-action{color:var(--accent)}.dshk-stats .dshk-stats-error{color:var(--dsw-alias-state-error-primary)}
.dshk-stats-toggle{display:flex;flex-wrap:wrap;gap:2px;padding:3px;border-radius:9px;background:var(--wash);width:fit-content;max-width:100%;box-sizing:border-box}
.dshk-stats-toggle button{flex:auto}.dshk-stats-toggle button[aria-pressed=true]{background:var(--surface);color:var(--ink);font-weight:600;box-shadow:0 0 0 1px var(--line)}
.dshk-stats-message{display:grid;justify-items:center;gap:8px;padding:20px 0}.dshk-stats-message progress{height:5px;accent-color:var(--accent)}
.dshk-stats-range,.dshk-stats-note{font-size:11px;color:var(--muted)}
.dshk-stats-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,88px),1fr));gap:10px;padding:12px 14px;border-radius:10px;background:var(--wash);color:var(--muted)}
.dshk-stats-summary strong{display:block;color:var(--ink);font-size:20px;font-weight:650;overflow-wrap:anywhere}
.dshk-stats-split{grid-column:1/-1;display:flex;gap:5px 18px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--line)}.dshk-stats-split b{font-weight:550;color:var(--ink)}
.dshk-stats{--chart-accent:color-mix(in srgb,var(--dsw-alias-state-success-primary,var(--accent)) 72%,var(--accent))}
.dshk-stats-bars{display:flex;gap:1px;height:72px;border-bottom:1px solid var(--line);margin:8px 0 4px}
.dshk-stats-bars button{display:flex;align-items:end;justify-content:center;flex:1;min-width:0;padding:0;border-radius:4px}
.dshk-stats-bars button[aria-pressed=true]{background:var(--wash);box-shadow:inset 0 -2px var(--accent)}
.dshk-stats-bars span{width:80%;max-width:36px;border-radius:3px 3px 0 0;background:var(--chart-accent);opacity:.65}.dshk-stats-bars button[aria-pressed=true] span{opacity:1}
.dshk-stats-table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px;text-align:end}.dshk-stats-table :is(th,td){padding:7px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere;text-align:end}
.dshk-stats-table :is(th,td):first-child{width:42%;text-align:start;padding-inline-end:8px}.dshk-stats-table :is(th,td):nth-child(2){width:14%}.dshk-stats-table th{color:var(--muted);font-weight:500}
.dshk-stats-table td:last-child{font-weight:600}.dshk-stats-track{display:block;height:4px;border-radius:2px;background:var(--wash);margin-top:5px;overflow:hidden}
.dshk-stats-share{display:block;height:100%;background:var(--chart-accent);border-radius:inherit}
.dshk-stats-detail-page[aria-busy=true]{min-height:var(--page-height,90px)}.dshk-stats-detail-page:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dshk-stats .dshk-stats-session{display:block;text-align:start;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;padding:0}
.dshk-stats button.dshk-stats-session{color:var(--accent);text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px}
.dshk-stats button.dshk-stats-session:hover{text-decoration-color:currentColor}
.dshk-stats-call{border-bottom:1px solid var(--line)}.dshk-stats-call summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:9px 2px}
.dshk-stats-call summary::-webkit-details-marker{display:none}.dshk-stats-call summary:hover{background:var(--wash)}.dshk-stats-call summary:focus-visible{outline:2px solid var(--accent)}
.dshk-stats-call summary::after{content:'';width:5px;height:5px;border:solid var(--muted);border-width:0 1px 1px 0;transform:rotate(45deg);margin-inline:2px;flex:none}
.dshk-stats-call[open] summary::after{transform:rotate(225deg)}.dshk-stats-call summary>span{min-width:0;flex:1;overflow-wrap:anywhere}
.dshk-stats-call summary small{display:block;font-size:11px;color:var(--muted);margin-top:2px}.dshk-stats-call dl{padding:10px 12px;background:var(--wash);border-radius:8px;margin:0 0 8px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:5px 10px;overflow-wrap:anywhere}
.dshk-stats-call :is(dt,dd){margin:0}.dshk-stats-call dt{color:var(--muted)}.dshk-stats-call dd{text-align:end}.dshk-stats-call dd .dshk-stats-session{margin-inline-start:auto;text-align:end}
.dshk-stats-pages{margin-top:8px;color:var(--muted)}.dshk-stats-pages button:disabled{cursor:default}
.dshk-error{margin-top:10px;padding:9px 11px;border-radius:9px;background:#fef2f2;color:#b91c1c;font-size:12px;white-space:pre-wrap}
.dshk-notice{margin-top:10px;padding:9px 11px;border-radius:9px;background:#f0fdf4;color:#15803d;font-size:12px}
.dshk-empty{padding:18px;text-align:center;color:#9ca3af;font-size:13px}
.dshk-accounts{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin-top:11px}
.dshk-accounts .dshk-account{display:grid;grid-template-columns:minmax(0,1fr);gap:9px;background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary)}
.dshk-accounts .dshk-account-active{border-color:var(--dsw-alias-brand-primary)}.dshk-accounts .dshk-account-name{overflow-wrap:anywhere;flex-wrap:wrap}.dshk-accounts .dshk-account-sub{color:var(--dsw-alias-label-secondary)}
.dshk-accounts .dshk-account-actions,.dshk-rename{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.dshk-accounts .dshk-danger{margin-inline-start:auto}.dshk-rename input{min-width:0;flex:1 1 150px}.dshk-accounts :is(button,input):focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.dshk-accounts [role=alert]{color:var(--dsw-alias-state-error-primary);font-size:12px}.dshk-accounts .dshk-label-saved{color:var(--dsw-alias-label-secondary);font-size:12px}
.dshk-wrap .dshk-usage{border-color:var(--dsw-alias-border-l1);margin-top:10px;padding-top:10px;overflow-wrap:anywhere}.dshk-accounts .dshk-usage{margin-top:0}.dshk-wrap .dshk-usage-foot{font-size:11px;flex-wrap:wrap;gap:5px;color:var(--dsw-alias-label-secondary)}.dshk-wrap .dshk-usage-metric{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}.dshk-wrap .dshk-bar{background:var(--dsw-alias-bg-layer-2)}.dshk-wrap .dshk-fill{background:var(--dsw-alias-state-success-primary)}
.dshk-account{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border:1px solid #eef0f3;border-radius:10px;background:#fcfcfd}
.dshk-account-active{border-color:#c4b5fd;background:#faf8ff}
.dshk-account-text{display:grid;gap:2px;min-width:0}
.dshk-account-name{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:650}
.dshk-account-sub{overflow:hidden;color:#6b7280;font-size:10.5px;text-overflow:ellipsis;white-space:nowrap}
.dshk-account-actions{display:flex;flex:none;gap:6px}
.dshk-danger{color:#b91c1c}
@media(max-width:620px){.dshk-grid{grid-template-columns:1fr}.dshk-field-wide{grid-column:auto}.dshk-auth-url-row{align-items:stretch;flex-direction:column}.dshk-head{align-items:flex-start;flex-direction:column}.dshk-usage-top{align-items:flex-start;flex-direction:column;gap:2px}.dshk-usage-metric{text-align:left}.dshk-model-sub{white-space:normal}.dshk-account{align-items:flex-start;flex-direction:column}.dshk-account-actions{flex-wrap:wrap}}
@media(prefers-color-scheme:dark){.dshk-notice{background:#0f2a1a;color:#86efac}.dshk-wrap{color:#f3f4f6}.dshk-card,.dshk-modal{border-color:#303642;background:#171a21}.dshk-modal-head{border-color:#303642}.dshk-status,.dshk-model{background:#1d2129;border-color:#303642;color:#d1d5db}.dshk-model:hover{border-color:#8b5cf6;background:#282333}.dshk-rate{background:#332a52;color:#c4b5fd}.dshk-pref{border-color:#303642}.dshk-btn,.dshk-input,.dshk-method{border-color:#434b59;background:#20242d;color:#f3f4f6}.dshk-method:hover{border-color:#8b5cf6;background:#282333}.dshk-method-icon{background:#332a52;color:#c4b5fd}.dshk-close:hover{background:#272c35}.dshk-form,.dshk-usage{border-color:#303642}.dshk-context{border-color:#303642}.dshk-context-label{color:#d1d5db}.dshk-field{color:#d1d5db}.dshk-code{border-color:#4338ca;background:#272447;color:#c7d2fe}.dshk-bar{background:#303642}.dshk-plan{background:#332a52;color:#c4b5fd}.dshk-link-btn{color:#c4b5fd}.dshk-quota{border-color:#434b59;background:#20242d;color:#d1d5db}.dshk-quota:hover{background:#282333}.dshk-account{background:#1d2129;border-color:#303642}.dshk-account-active{border-color:#8b5cf6;background:#282333}.dshk-account-sub{color:#9ca3af}.dshk-danger{color:#fca5a5}}
`
      if (created) document.head.appendChild(style)
      return () => {
        if (style && style.parentNode) style.parentNode.removeChild(style)
      }
    }

    function formatTokens(value) {
      if (!Number.isFinite(value)) return undefined
      if (value >= 1000000) return `${(value / 1000000).toFixed(value % 1000000 === 0 ? 0 : 1)}M`
      if (value >= 1000) return `${Math.round(value / 1000)}K`
      return String(value)
    }

    function formatAmount(value) {
      if (!Number.isFinite(value)) return '0'
      return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)
    }

    function formatDate(value) {
      const date = new Date(value)
      if (!Number.isFinite(date.getTime())) return ''
      return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    }

    let transientPreference
    function readShowTurnCredits() {
      if (transientPreference !== undefined) return transientPreference
      try {
        return window.localStorage.getItem(TURN_CREDITS_KEY) !== 'false'
      } catch {
        return true
      }
    }

    // One storage listener for the entire set of mounted turn tails.
    const preferenceListeners = new Set()
    function syncPreference(event) {
      if (event?.key && event.key !== TURN_CREDITS_KEY) return
      const enabled = readShowTurnCredits()
      for (const notify of preferenceListeners) notify(enabled)
    }

    function useShowTurnCredits() {
      const [enabled, setEnabled] = useState(readShowTurnCredits)
      useEffect(() => {
        if (!preferenceListeners.size) window.addEventListener('storage', syncPreference)
        preferenceListeners.add(setEnabled)
        return () => {
          preferenceListeners.delete(setEnabled)
          if (!preferenceListeners.size) window.removeEventListener('storage', syncPreference)
        }
      }, [])
      return enabled
    }

    function writeShowTurnCredits(enabled) {
      try {
        window.localStorage.setItem(TURN_CREDITS_KEY, enabled ? 'true' : 'false')
        transientPreference = undefined
      } catch {
        // Restricted storage environments keep the in-page state for the tab lifetime.
        transientPreference = enabled
      }
      syncPreference()
    }

    const regularCredits = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const smallCredits = new Intl.NumberFormat(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 })
    const exactCredits = new Intl.NumberFormat(undefined, { maximumFractionDigits: 12 })

    function formatExactCredits(value) {
      return Number.isFinite(value) ? exactCredits.format(value) : '—'
    }

    function formatTurnCredits(value) {
      if (!Number.isFinite(value) || value <= 0) return '0'
      if (value < 0.0001) return `<${smallCredits.format(0.0001)}`
      return (value < 0.01 ? smallCredits : regularCredits).format(value)
    }

    // Bound concurrent reads even when a session mounts many completed turns.
    const pendingTurns = new Set()
    let activeTurns = 0
    function drainTurns() {
      while (activeTurns < 3 && pendingTurns.size) {
        const task = pendingTurns.values().next().value
        pendingTurns.delete(task)
        activeTurns++
        void task().finally(() => {
          activeTurns--
          drainTurns()
        })
      }
    }

    // The action slot supplies a message id. Share one index of completed turns
    // across all actions in a timeline; never copy prompts or scan message text.
    const turnIndexes = new WeakMap()
    function closingTurn(snapshot, messageId) {
      const timeline = snapshot?.timeline
      if (!timeline || !messageId) return undefined
      let byMessage = turnIndexes.get(timeline)
      if (!byMessage) {
        byMessage = new Map()
        for (const key of timeline.turnOrder) {
          const turn = timeline.turns.get(key)
          if (!turn?.end) continue
          const id = turn.data?.get('turn-tail')?.closing?.finalNode?.messageId
          if (id) byMessage.set(id, turn)
        }
        turnIndexes.set(timeline, byMessage)
      }
      return byMessage.get(messageId)
    }

    function KiroTurnCredits({ ctx, ns = NS, sessionId, messageId, useChat }) {
      const t = useMemo(() => translator(ctx, ns), [ctx, ns])
      const enabled = useShowTurnCredits()
      const turn = useChat(snapshot => enabled ? closingTurn(snapshot, messageId) : undefined)
      const [result, setResult] = useState(undefined)
      const anchor = React.useRef(null)
      const panel = React.useRef(null)
      const panelId = React.useId()
      const [expanded, setExpanded] = useState(false)
      const from = turn?.start?.time
      const to = turn?.end?.time
      const query = enabled && sessionId && Number.isSafeInteger(turn?.turn) && turn.turn >= 0
        && Number.isFinite(from) && Number.isFinite(to) && to >= from
        ? new URLSearchParams({ sessionId, turn: turn.turn, from, to }).toString()
        : ''

      useEffect(() => {
        setExpanded(false)
        if (!query) {
          setResult(undefined)
          return
        }
        const controller = new AbortController()
        const { signal } = controller
        let observer
        const task = async () => {
          try {
            const summary = await api(`/turn-credits?${query}`, { signal })
            if (!signal.aborted) setResult({ query, summary, time: Date.now() })
          } catch {
            if (!signal.aborted) setResult({ query })
          }
        }
        const enqueue = () => {
          observer?.disconnect()
          if (signal.aborted) return
          pendingTurns.add(task)
          drainTurns()
        }
        if (anchor.current && typeof window.IntersectionObserver === 'function') {
          observer = new window.IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) enqueue()
          }, { rootMargin: '160px' })
          observer.observe(anchor.current)
        } else {
          enqueue()
        }
        return () => {
          observer?.disconnect()
          pendingTurns.delete(task)
          controller.abort()
        }
      }, [query])

      useEffect(() => {
        const box = panel.current
        if (!expanded || !box) return
        const view = box.ownerDocument.defaultView
        const dismiss = event => {
          if (event.target !== box && box.matches(':popover-open')) box.hidePopover()
        }
        view.addEventListener('resize', dismiss)
        view.addEventListener('scroll', dismiss, true)
        return () => {
          view.removeEventListener('resize', dismiss)
          view.removeEventListener('scroll', dismiss, true)
        }
      }, [expanded, query])

      if (!query) return null
      if (result?.query !== query) {
        return React.createElement('span', { ref: anchor, className: 'dshk-turn-anchor', 'aria-hidden': true })
      }
      const { summary } = result
      if (!Number.isFinite(summary?.calls) || summary.calls <= 0 || !Number.isFinite(summary.credits)) return null
      const cost = summary.calls > 1
        ? t('turnCreditsTitle').replace('{calls}', String(summary.calls))
        : t('turnCreditsSingleTitle')
      const session = Number.isFinite(summary.sessionCredits)
        ? t('sessionCredits').replace('{time}', formatDate(result.time)).replace('{credits}', formatTurnCredits(summary.sessionCredits))
        : ''
      const label = formatTurnCredits(summary.credits)
      const precise = `${formatExactCredits(summary.credits)} ${t('turnCredits')}`
      const metrics = [['turnChat', precise], ['statsCalls', formatAmount(summary.calls)]]
      for (const [key, value] of [['statsInput', summary.inputTokens], ['statsOutput', summary.outputTokens]]) {
        if (Number.isFinite(value)) metrics.push([key, `${summary.estimated === false ? '' : '≈'}${formatAmount(value)}`])
      }
      if (Number.isFinite(summary.durationMs)) metrics.push(['turnDuration', `${formatAmount(summary.durationMs)} ms`])
      function placePanel(event) {
        const box = panel.current
        if (!box) return
        const rect = event.currentTarget.getBoundingClientRect()
        const view = box.ownerDocument.defaultView
        const above = rect.top > view.innerHeight / 2
        box.style.left = `${Math.max(12, Math.min(rect.left, view.innerWidth - 294))}px`
        box.style.top = above ? 'auto' : `${rect.bottom + 6}px`
        box.style.bottom = above ? `${view.innerHeight - rect.top + 6}px` : 'auto'
      }
      return React.createElement(React.Fragment, null,
        React.createElement('button', {
          type: 'button', className: 'dshk-turn-credits', title: `${cost} · ${precise}`,
          'aria-label': `${t('turnOpen')} · ${precise}`, 'aria-expanded': expanded,
          'data-action-ongoing': expanded ? '' : undefined, onClick: placePanel,
          popoverTarget: panelId, popoverTargetAction: 'toggle',
        }, React.createElement('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none',
          stroke: 'currentColor', strokeWidth: 1.35, 'aria-hidden': true },
          React.createElement('path', { d: 'M8 1.5 14.5 8 8 14.5 1.5 8Z M8 5.5 10.5 8 8 10.5 5.5 8Z' })), label),
        React.createElement('div', { id: panelId, className: 'dshk-turn-info', popover: 'auto', ref: panel,
          role: 'group', 'aria-label': cost, onToggle: event => setExpanded(event.newState === 'open') },
          expanded && React.createElement('dl', null, metrics.map(([key, value]) => React.createElement(React.Fragment, { key },
            React.createElement('dt', null, t(key)), React.createElement('dd', null, value)))),
          expanded && session && React.createElement('p', null, session)))
    }

    function KiroLogo() {
      return React.createElement('svg', {
        className: 'dshk-logo',
        viewBox: '0 0 1200 1200',
        fill: 'none',
        focusable: 'false',
        'aria-hidden': 'true',
      },
      React.createElement('rect', { width: 1200, height: 1200, rx: 260, fill: '#9046FF' }),
      React.createElement('path', {
        d: 'M398.554 818.914C316.315 1001.03 491.477 1046.74 620.672 940.156C658.687 1059.66 801.052 970.473 852.234 877.795C964.787 673.567 919.318 465.357 907.64 422.374C827.637 129.443 427.623 128.946 358.8 423.865C342.651 475.544 342.402 534.18 333.458 595.051C328.986 625.86 325.507 645.488 313.83 677.785C306.873 696.424 297.68 712.819 282.773 740.645C259.915 783.881 269.604 867.113 387.87 823.883L399.051 818.914H398.554Z',
        fill: 'white',
      }),
      React.createElement('path', {
        d: 'M636.123 549.353C603.328 549.353 598.359 510.097 598.359 486.742C598.359 465.623 602.086 448.977 609.293 438.293C615.504 428.852 624.697 424.131 636.123 424.131C647.555 424.131 657.492 428.852 664.447 438.541C672.398 449.474 676.623 466.12 676.623 486.742C676.623 525.998 661.471 549.353 636.375 549.353H636.123Z',
        fill: 'black',
      }),
      React.createElement('path', {
        d: 'M771.24 549.353C738.445 549.353 733.477 510.097 733.477 486.742C733.477 465.623 737.203 448.977 744.41 438.293C750.621 428.852 759.814 424.131 771.24 424.131C782.672 424.131 792.609 428.852 799.564 438.541C807.516 449.474 811.74 466.12 811.74 486.742C811.74 525.998 796.588 549.353 771.492 549.353H771.24Z',
        fill: 'black',
      }))
    }

    const ALERT_KEY = 'dsh-kiro.quota-alerts.v1'
    const defaultAlerts = { enabled: true, low: 20, critical: 5 }
    const alertListeners = new Set()
    const quotaListeners = new Set()
    let temporaryAlerts
    function validAlerts(value) {
      return typeof value?.enabled === 'boolean' && Number.isInteger(value.low) && Number.isInteger(value.critical)
        && value.critical >= 1 && value.critical < value.low && value.low <= 100
    }
    function readAlerts() {
      if (temporaryAlerts) return temporaryAlerts
      try {
        const stored = JSON.parse(window.localStorage.getItem(ALERT_KEY))
        if (validAlerts(stored)) return { enabled: stored.enabled, critical: stored.critical, low: stored.low }
      } catch { /* A damaged preference is not a reason to hide the quota. */ }
      return defaultAlerts
    }
    function syncAlerts(event) {
      if (event && event.key !== null && event.key !== ALERT_KEY) return
      const value = readAlerts()
      for (const notify of alertListeners) notify(value)
    }
    function useQuotaAlerts() {
      const [alerts, setAlerts] = useState(readAlerts)
      useEffect(() => {
        if (!alertListeners.size) window.addEventListener('storage', syncAlerts)
        alertListeners.add(setAlerts)
        return () => {
          alertListeners.delete(setAlerts)
          if (!alertListeners.size) window.removeEventListener('storage', syncAlerts)
        }
      }, [])
      return alerts
    }
    function useQuotaAlertSettings(t, alerts) {
      const [draft, setDraft] = useState(null)
      const [feedback, setFeedback] = useState('')
      const current = draft || alerts
      const values = { enabled: current.enabled, low: Number(current.low), critical: Number(current.critical) }
      const valid = validAlerts(values)
      function save(next) {
        if (!validAlerts(next)) return
        try {
          window.localStorage.setItem(ALERT_KEY, JSON.stringify(next))
          temporaryAlerts = undefined
        } catch { temporaryAlerts = next }
        syncAlerts(); setDraft(null)
        setFeedback(temporaryAlerts ? 'alertTemporary' : 'alertSaved')
      }
      function field(key, name) {
        return React.createElement('label', null, `${t(name)} · ${t('alertBelow')}`,
          React.createElement('input', { className: 'dshk-input', type: 'number', min: 1, max: 100, step: 1,
            'aria-label': `${t(name)} (%)`, 'aria-invalid': !valid, value: current[key],
            onChange: event => { setFeedback(''); setDraft({ ...current, [key]: event.target.value }) },
            onKeyDown: event => { if (event.key === 'Enter' && valid) save(values) } }), '%')
      }
      return React.createElement('div', { className: 'dshk-alerts' },
        React.createElement('label', null, React.createElement('input', { type: 'checkbox', className: 'dshk-check',
          checked: alerts.enabled, onChange: event => save({ ...alerts, enabled: event.target.checked }) }), t('alertEnabled')),
        React.createElement('small', null, t('alertNote')),
        alerts.enabled && React.createElement('div', { className: 'dshk-alert-fields' },
          field('low', 'alertLow'), field('critical', 'alertCritical'),
          React.createElement('button', { className: 'dshk-btn', type: 'button', disabled: !valid || !draft,
            onClick: () => save(values) }, t('saveLabel')),
          React.createElement('button', { className: 'dshk-btn', type: 'button', onClick: () => save(defaultAlerts) }, t('alertReset'))),
        !valid && React.createElement('div', { role: 'alert' }, t('alertInvalid')),
        feedback && React.createElement('small', { role: 'status' }, t(feedback)))
    }
    function alertLevel(percent, alerts) {
      if (!alerts.enabled || !Number.isFinite(percent)) return ''
      return percent < alerts.critical ? 'critical' : percent < alerts.low ? 'low' : ''
    }
    function balanceDate(t, usage, row) {
      const date = row.resetAt || usage.resetAt
      if (!date) return t('balanceUnknown')
      const expires = (row.kind === 'bonus' || row.kind === 'addon') && date !== usage.resetAt
      return `${t(expires ? 'expiresOn' : 'resets')} ${formatDate(date)}`
    }
    function quotaWarning(t, usage, alerts) {
      const row = tightestRow(usage)
      const level = alertLevel(row?.unlimited ? undefined : row?.remainingPercent, alerts)
      return level && React.createElement('div', { className: `dshk-warn-${level}`, role: 'status' },
        `${row.label} · ${t(level === 'critical' ? 'alertCritical' : 'alertLow')} · ${t('alertBelow')} ${alerts[level]}%`)
    }
    function notifyQuotaChanged() {
      for (const notify of quotaListeners) notify()
    }

    /** Percentage at the precision a quota figure is worth. */
    function formatPercent(value) {
      if (!Number.isFinite(value)) return '0'
      return new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value)
    }

    /** The row with the least room left, which is the one that decides the next turn. */
    function tightestRow(usage) {
      const rows = Array.isArray(usage.rows) ? usage.rows : []
      const bounded = rows.filter(row => row.unlimited !== true && Number.isFinite(row.remainingPercent))
      if (bounded.length === 0) return rows[0]
      return bounded.reduce((worst, row) => row.remainingPercent < worst.remainingPercent ? row : worst)
    }

    /**
     * The plan quota beside the composer.
     *
     * The settings card is where usage is studied; this is where it is noticed,
     * because the number that decides whether the next turn is refused should
     * not require opening a panel. Clicking forces a refresh.
     */
    /** Whether this session's next request is routed to Kiro. */
    function isKiroModel(state) {
      const current = state?.current
      return Boolean(current && current.provider === 'kiro' && typeof current.model === 'string')
    }

    function KiroQuota({ ctx, ns = NS, directory }) {
      const alerts = useQuotaAlerts()
      const pending = React.useRef(null)
      const t = useMemo(() => translator(ctx, ns), [ctx, ns])
      const [usage, setUsage] = useState(undefined)
      const [busy, setBusy] = useState(false)
      const [failed, setFailed] = useState(false)

      // The session's own selection decides eligibility. Its transient `status`
      // does not: reading usage re-reads usage, and a catalog reload must not
      // blink the chip away — the same reason the Antigravity chip ignores it.
      const subscribe = useCallback((onChange) => (
        typeof directory?.subscribe === 'function' ? directory.subscribe(onChange) : () => {}
      ), [directory])
      const getSnapshot = useCallback(() => (
        typeof directory?.getSnapshot === 'function' ? directory.getSnapshot() : undefined
      ), [directory])
      const selected = useStoreSnapshot(subscribe, getSnapshot, getSnapshot)
      const eligible = isKiroModel(selected)

      const load = useCallback(async (force) => {
        pending.current?.abort()
        const controller = new AbortController()
        pending.current = controller
        try {
          const value = await api('/usage', { signal: controller.signal, ...force ? { method: 'POST' } : {} })
          if (controller.signal.aborted) return
          setUsage(value)
          setFailed(false)
        } catch {
          // A figure that only decorates the composer must not grow an error box.
          if (!controller.signal.aborted) setFailed(true)
        }
      }, [])

      useEffect(() => {
        // A session routed elsewhere has nothing to spend here, and polling for
        // it would read a quota the user is not using.
        if (!eligible) return undefined
        const reload = () => { setUsage(undefined); void load(false) }
        quotaListeners.add(reload)
        reload()
        // The Host caches usage for five minutes, so this reads the cache and
        // reaches the provider only when that entry has expired.
        const timer = window.setInterval(() => { void load(false) }, 300000)
        return () => { quotaListeners.delete(reload); pending.current?.abort(); window.clearInterval(timer) }
      }, [eligible, load])

      if (!eligible || failed || usage === undefined) return null
      const row = tightestRow(usage)
      if (row === undefined) return null

      const unlimited = row.unlimited === true || !Number.isFinite(row.remainingPercent)
      const percent = unlimited ? undefined : row.remainingPercent
      const label = unlimited ? t('quotaUnlimited') : t('quotaLeft').replace('{percent}', formatPercent(percent))
      const level = alertLevel(percent, alerts)
      const tone = level ? ` dshk-quota-${level}` : ''
      const warning = level ? t(level === 'critical' ? 'alertCritical' : 'alertLow') : ''
      const detail = [
        warning,
        usage.plan,
        ...(Array.isArray(usage.rows) ? usage.rows : []).map((entry) => {
          const amount = entry.unlimited === true
            ? t('quotaUnlimited')
            : `${formatAmount(entry.used)} / ${formatAmount(entry.limit)}`
          const left = entry.unlimited === true || !Number.isFinite(entry.remainingPercent)
            ? ''
            : ` · ${formatPercent(entry.remainingPercent)}% ${t('remaining')}`
          return `${entry.label}: ${amount}${left} · ${balanceDate(t, usage, entry)}`
        }),
        usage.fetchedAt ? `${t('updated')} ${formatDate(usage.fetchedAt)}` : '',
      ].filter(Boolean).join('\n')

      return React.createElement('button', {
        className: `dshk-quota${tone}`,
        type: 'button',
        title: detail,
        'aria-label': [t('quotaTitle'), label, warning].filter(Boolean).join(' · '),
        disabled: busy,
        onClick: () => {
          setBusy(true)
          void load(true).finally(() => setBusy(false))
        },
      },
      React.createElement('span', { className: 'dshk-quota-dot' }),
      label)
    }

    const statsPeriods = { today: 'statsToday', week: 'statsWeek', month: 'statsMonth', '7d': 'stats7d', '30d': 'stats30d', all: 'statsAll' }
    const statsGroups = { models: 'statsModel', accounts: 'account', sessions: 'statsSession', purposes: 'statsPurpose' }
    const statsPageSize = 8
    const callsPerPage = 10
    const statsPurposes = new Map([
      ['chat', 'statsChat'], ['session-title', 'statsSessionTitle'], ['compact', 'statsCompaction'],
      ['compaction', 'statsCompaction'], ['translation', 'statsTranslation'], ['timeline-report', 'statsTimeline'],
      ['auto-review', 'statsReview'],
    ])
    const statsOutcomes = new Map([
      ['stop', 'statsStop'], ['completed', 'statsStop'], ['tool-calls', 'statsTools'], ['max-tokens', 'statsMaxTokens'],
      ['aborted', 'statsAborted'], ['interrupted', 'statsInterrupted'], ['error', 'statsFailed'],
    ])
    const statsPercent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })
    const statsTime = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })

    function statsCredit(value) {
      const exact = formatExactCredits(value)
      return React.createElement('span', { title: exact, 'aria-label': exact }, formatTurnCredits(value))
    }

    function statsToggle(t, label, options, current, select) {
      return React.createElement('div', {
        className: 'dshk-stats-toggle', role: 'group', 'aria-label': t(label),
      }, Object.entries(options).map(([value, key]) => React.createElement('button', {
        type: 'button', key: value, 'aria-pressed': current === value,
        onClick: () => { if (value !== current) select(value) },
      }, t(key))))
    }

    // Use the Host's day keys as-is, even if the browser is in another time zone.
    function statsTrend(t, days, selected, select) {
      if (days.length < 2) return null
      const peak = Math.max(...days.map(day => day.credits))
      const detail = day => `${day.key} · ${t('statsCredits')}: ${formatTurnCredits(day.credits)} · ${t('statsCalls')}: ${formatAmount(day.calls)}`
      const current = days.find(day => day.key === selected) ?? days[days.length - 1]
      return React.createElement('div', { role: 'group', 'aria-label': t('statsTrend') },
        React.createElement('div', { className: 'dshk-stats-labels' },
          React.createElement('span', null, t('statsTrend')),
          React.createElement('span', null, detail(current))),
        React.createElement('div', { className: 'dshk-stats-bars' }, days.map(day => {
          const label = detail(day)
          return React.createElement('button', {
            type: 'button', key: day.key, 'aria-label': label, title: `${day.key} · ${t('statsCredits')}: ${formatExactCredits(day.credits)}`, 'aria-pressed': current === day,
            tabIndex: current === day ? 0 : -1,
            onKeyDown: event => {
              const target = event.currentTarget
              const next = event.key === 'ArrowRight' ? target.nextElementSibling
                : event.key === 'ArrowLeft' ? target.previousElementSibling : undefined
              if (next) { event.preventDefault(); next.focus() }
            },
            onClick: () => select(day.key), onFocus: () => select(day.key),
          }, React.createElement('span', {
            'aria-hidden': true,
            style: { height: day.credits > 0 ? `max(2px, ${100 * day.credits / peak}%)` : '0' },
          }))
        })),
        React.createElement('div', { className: 'dshk-stats-labels', 'aria-hidden': true },
          React.createElement('span', null, days[0].key.slice(5)),
          React.createElement('span', null, days[days.length - 1].key.slice(5))))
    }

    function creditAccountLabel(t, accounts, id) {
      if (!id) return t('statsUnassigned')
      if (id === 'source:kiro') return t('statsKiroAccount')
      if (id === 'source:managed') return t('statsManagedAccount')
      const account = accounts.find(item => item.id === id)
      if (account && !accounts.some(other => other.id !== id && other.label === account.label)) return account.label
      return `${account?.label || t('statsHistoryAccount')} · ${id.slice(-6)}`
    }

    function statsSession({ t, sessionTitles, openSession, currentSessionId }, id) {
      if (!id) return t('statsUnknown')
      const title = sessionTitles?.get(id)?.trim()
      const label = title || (id.length > 16 ? `…${id.slice(-10)}` : id)
      const props = { className: 'dshk-stats-session', title: title ? `${title}\n${id}` : id }
      const text = id === currentSessionId ? `${t('statsCurrent')} · ${label}` : label
      return title && typeof openSession === 'function'
        ? React.createElement('button', { ...props, type: 'button', onClick: () => openSession(id) }, text)
        : React.createElement('span', props, text)
    }

    function statsPurpose(t, key) {
      if (!key) return t('statsUnassigned')
      return React.createElement('span', { title: key }, t(statsPurposes.get(key) ?? 'statsOther'))
    }

    function statsTable(context, data, group, limit) {
      const { t, accounts } = context
      const rowLabel = key => {
        if (group === 'accounts') return creditAccountLabel(t, accounts, key)
        if (group === 'purposes') return statsPurpose(t, key)
        if (group === 'sessions') return statsSession(context, key)
        return key || t('statsUnknown')
      }
      return React.createElement('table', { className: 'dshk-stats-table' },
        React.createElement('thead', null, React.createElement('tr', null,
          [statsGroups[group], 'statsCount', 'statsShare', 'statsCredits'].map(key =>
            React.createElement('th', { key, scope: 'col' }, t(key))))),
        React.createElement('tbody', null, data[group].slice(0, limit).map(row => {
          const share = data.credits > 0 ? Math.min(1, row.credits / data.credits) : 0
          const percent = share > 0 && share < 0.001 ? `<${statsPercent.format(0.001)}` : statsPercent.format(share)
          return React.createElement('tr', { key: row.key },
            React.createElement('td', null, rowLabel(row.key),
              data.credits > 0 && data[group].length > 1 && React.createElement('span', { className: 'dshk-stats-track', 'aria-hidden': true },
                React.createElement('span', { className: 'dshk-stats-share', style: { width: `${100 * share}%` } }))),
            React.createElement('td', null, formatAmount(row.calls)),
            React.createElement('td', null, data.credits > 0 ? percent : '—'),
            React.createElement('td', null, statsCredit(row.credits)))
        })))
    }

    function statsSummary(t, data) {
      const costs = new Map([['statsChat', 0], ['statsAuxiliary', 0]])
      for (const row of data.purposes) {
        // Missing legacy purposes belong to neither chat nor auxiliary activity.
        const key = !row.key ? 'statsUnassigned' : row.key === 'chat' ? 'statsChat' : 'statsAuxiliary'
        costs.set(key, (costs.get(key) ?? 0) + row.credits)
      }
      const metric = (label, value) => React.createElement('div', null, t(label), React.createElement('strong', null, value))
      return React.createElement('div', { className: 'dshk-stats-summary' },
        metric('statsCredits', statsCredit(data.credits)), metric('statsCalls', formatAmount(data.calls)),
        metric('statsAverage', statsCredit(data.credits / data.calls)),
        React.createElement('div', { className: 'dshk-stats-split' }, Array.from(costs, ([label, value]) =>
          React.createElement('span', { key: label }, `${t(label)} `, React.createElement('b', null, statsCredit(value))))))
    }

    function statsCall(context, item, key) {
      const { t, accounts } = context
      const time = new Date(item.timestamp)
      const estimated = item.estimated !== false
      const tokens = value => Number.isFinite(value) ? `${estimated ? '≈' : ''}${formatAmount(value)}` : undefined
      const when = Number.isFinite(time.getTime()) ? time.toLocaleString() : '—'
      const outcome = statsOutcomes.get(item.outcome)
      const fields = [
        ['statsTime', when], ['statsCredits', formatExactCredits(item.credits)],
        ['account', creditAccountLabel(t, accounts, item.accountId)], ['statsSession', statsSession(context, item.sessionId)],
        ['statsTurn', item.turn], ['statsStep', item.step],
        ['statsInput', tokens(item.inputTokens)], ['statsOutput', tokens(item.outputTokens)],
        ['statsDuration', Number.isFinite(item.durationMs) ? `${formatAmount(item.durationMs)} ms` : undefined],
        ['statsOutcome', outcome ? t(outcome) : undefined],
      ]
      return React.createElement('details', { key, className: 'dshk-stats-call' },
        React.createElement('summary', null,
          React.createElement('span', null, item.model || t('statsUnknown'),
            React.createElement('small', null, when, ' · ', statsPurpose(t, item.purpose))),
          React.createElement('strong', null, statsCredit(item.credits))),
        React.createElement('dl', null, fields.map(([name, value]) =>
          React.createElement(React.Fragment, { key: name }, React.createElement('dt', null, t(name)), React.createElement('dd', null, value ?? '—')))),
        estimated && (Number.isFinite(item.inputTokens) || Number.isFinite(item.outputTokens)) &&
          React.createElement('p', { className: 'dshk-stats-note' }, t('statsEstimate')))
    }

    function statsDetails(context, page, offset, navigate, retry) {
      const { t } = context
      if (!page?.value) return React.createElement('div', { role: 'status', className: 'dshk-stats-message' },
        !page && React.createElement('progress', { 'aria-label': t('statsDetailsLoading') }),
        React.createElement('p', { className: page ? 'dshk-stats-error' : undefined }, t(page ? 'statsDetailsError' : 'statsDetailsLoading')),
        page && React.createElement('button', { type: 'button', className: 'dshk-stats-action', onClick: retry }, t('statsDetailsRetry')))
      const { total, items } = page.value
      const end = offset + items.length
      return React.createElement('div', null,
        items.length === 0 && React.createElement('p', null, t('statsEmpty')),
        items.map((item, index) => statsCall(context, item, offset + index)),
        (offset > 0 || total > callsPerPage) && React.createElement('div', { className: 'dshk-stats-pages' },
          React.createElement('button', { type: 'button', disabled: offset === 0, onClick: () => navigate(Math.max(0, offset - callsPerPage)) }, t('statsPrevious')),
          React.createElement('span', { role: 'status' }, items.length ? `${offset + 1}–${end} / ${formatAmount(total)}` : '—'),
          React.createElement('button', { type: 'button', disabled: end >= total || !items.length, onClick: () => navigate(offset + callsPerPage) }, t('statsNext'))))
    }

    function KiroCreditStats(context) {
      const { t } = context
      // Local aggregates share a snapshot. Only the details view requests a page.
      const [query, setQuery] = useState({ period: 'today' })
      const [result, setResult] = useState(undefined)
      const [group, setGroup] = useState('models')
      const [limit, setLimit] = useState(statsPageSize)
      const [day, setDay] = useState('')
      const [page, setPage] = useState({ offset: 0 })
      const detailList = React.useRef(null)
      const [details, setDetails] = useState(undefined)
      useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller
        void api(`/credits/stats?period=${query.period}`, { signal, cache: 'no-store' }).then(data => {
          if (signal.aborted) return
          const valid = data?.period === query.period && Number.isFinite(data.calls) && Number.isFinite(data.credits) && Number.isFinite(data.to)
            && ['days', ...Object.keys(statsGroups)].every(key => Array.isArray(data[key]))
          setResult({ query, data: valid ? data : undefined })
        }).catch(() => { if (!signal.aborted) setResult({ query }) })
        return () => controller.abort()
      }, [query])

      const loading = result?.query !== query
      const data = loading ? undefined : result.data
      const detailData = group === 'details' && data?.calls > 0 ? data : undefined
      useEffect(() => {
        if (!detailData) return
        const controller = new AbortController()
        const { signal } = controller
        const { period, to } = detailData
        const path = `/credits/details?period=${period}&offset=${page.offset}&limit=${callsPerPage}&to=${to}`
        void api(path, { signal, cache: 'no-store' }).then(value => {
          if (signal.aborted) return
          const valid = value?.period === period && value.to === to && Number.isSafeInteger(value.total)
            && Array.isArray(value.items) && value.items.length <= callsPerPage
          setDetails({ page, value: valid ? value : undefined })
        }).catch(() => { if (!signal.aborted) setDetails({ page }) })
        return () => controller.abort()
      }, [detailData, page])
      const navigate = offset => setPage({ offset })
      const changePage = offset => {
        const list = detailList.current
        if (list) {
          list.style.setProperty('--page-height', `${list.offsetHeight}px`)
          list.focus({ preventScroll: true })
          list.scrollIntoView({ block: 'nearest' })
        }
        navigate(offset)
      }
      const choosePeriod = period => {
        setLimit(statsPageSize)
        setDay('')
        navigate(0)
        setQuery({ period })
      }
      const chooseGroup = value => { setLimit(statsPageSize); navigate(0); setGroup(value) }
      const days = query.period === 'all' ? [] : data?.days ?? []
      const range = days.length > 1 ? `${days[0].key} – ${days[days.length - 1].key}` : days[0]?.key || t(statsPeriods[query.period])
      return React.createElement('section', { className: 'dshk-stats', 'aria-label': t('statsTitle') },
        React.createElement('header', null,
          React.createElement('h3', null, t('statsTitle')),
          React.createElement('div', { className: 'dshk-stats-tools' },
            data && React.createElement('span', { className: 'dshk-stats-range' }, `${range} · ${t('updated')} ${statsTime.format(data.to)}`),
            React.createElement('button', {
              type: 'button', className: 'dshk-stats-action', disabled: loading, onClick: () => choosePeriod(query.period),
            }, t('statsRefresh')))),
        statsToggle(t, 'statsPeriod', statsPeriods, query.period, choosePeriod),
        !data || data.calls === 0
          ? React.createElement('div', { className: 'dshk-stats-message', role: 'status' },
              loading && React.createElement('progress', { 'aria-label': t('statsLoading') }),
              React.createElement('p', { className: !loading && !data ? 'dshk-stats-error' : undefined },
                t(loading ? 'statsLoading' : data ? 'statsEmpty' : 'statsError')))
          : React.createElement(React.Fragment, null,
              statsSummary(t, data),
              statsTrend(t, days, day, setDay),
              days.length > 1 && React.createElement('strong', null, t('statsPeriodSummary')),
              statsToggle(t, 'statsGroup', { ...statsGroups, details: 'statsDetails' }, group, chooseGroup),
              group === 'details'
                ? React.createElement('div', { ref: detailList, className: 'dshk-stats-detail-page', tabIndex: -1,
                    'aria-label': t('statsDetails'), role: 'region', 'aria-busy': details?.page !== page },
                    statsDetails(context, details?.page === page ? details : undefined, page.offset, changePage, () => changePage(page.offset)))
                : statsTable(context, data, group, limit),
              group !== 'details' && data[group].length > limit && React.createElement('button', {
                className: 'dshk-stats-action', type: 'button', onClick: () => setLimit(limit + statsPageSize),
              }, t('statsMore').replace('{count}', formatAmount(data[group].length - limit))),
              data.legacyCalls > 0 && React.createElement('p', { className: 'dshk-stats-note' },
                t('statsLegacy').replace('{calls}', formatAmount(data.legacyCalls)))),
        React.createElement('p', { className: 'dshk-stats-note' }, t('statsHint')))
    }

    function balancePanel(t, usage, alerts, title) {
      const rows = usage.rows || []
      return React.createElement('div', { className: 'dshk-usage' },
        React.createElement('div', { className: 'dshk-usage-top' },
          React.createElement('span', { className: 'dshk-heading' }, title),
          React.createElement('span', { className: 'dshk-plan' }, usage.plan)),
        quotaWarning(t, usage, alerts),
        rows.length === 0 && React.createElement('div', { className: 'dshk-meta' }, t('balanceEmpty')),
        rows.map(row => {
          const bounded = !row.unlimited && Number.isFinite(row.remainingPercent)
          const remaining = Number.isFinite(row.remaining) ? row.remaining : Math.max(0, row.limit - row.used)
          const left = bounded ? t('balanceLeft').replace('{amount}', formatAmount(remaining))
            .replace('{percent}', formatPercent(row.remainingPercent)) : t('unlimited')
          return React.createElement('div', { className: 'dshk-usage-row', key: row.id },
            React.createElement('div', { className: 'dshk-usage-top' },
              React.createElement('span', { className: 'dshk-usage-name' }, row.label),
              React.createElement('span', { className: 'dshk-usage-metric' },
                `${formatAmount(row.used)}${bounded ? ` / ${formatAmount(row.limit)}` : ''} ${t('used')} · ${left}`)),
            bounded && React.createElement('div', { className: 'dshk-bar', 'aria-hidden': true },
              React.createElement('div', { className: 'dshk-fill',
                style: { width: `${Math.max(0, Math.min(100, row.remainingPercent))}%` } })),
            React.createElement('div', { className: 'dshk-usage-foot' }, balanceDate(t, usage, row)))
        }),
        React.createElement('div', { className: 'dshk-usage-foot' }, `${t('updated')} ${formatDate(usage.fetchedAt)}`))
    }

    // Non-active balances live only in this view. Key them by both account and
    // credential generation so a re-login cannot display a previous plan.
    function useAccountTools(t, status, setStatus, busy, setBusy, alerts, setNotice) {
      const [draft, setDraft] = useState(null)
      const [saved, setSaved] = useState('')
      const [balances, setBalances] = useState(() => new Map())
      const pending = React.useRef(new Map())
      const revision = status?.accounts?.revision
      const activeId = status?.accounts?.activeAccountId
      const accountKey = account => JSON.stringify([account.id, account.credentialRevision])
      useEffect(() => {
        if (draft && !status?.accounts?.accounts?.some(row => row.id === draft.id)) {
          setDraft(null); setNotice(t('editRemoved'))
        }
      }, [draft, status?.accounts, t, setNotice])
      useEffect(() => {
        setDraft(null); setSaved(''); setBalances(new Map())
        return () => {
          for (const request of pending.current.values()) request.abort()
          pending.current.clear()
        }
      }, [activeId])

      const rename = async () => {
        const label = draft.label.trim()
        if (busy || !label || draft.invalid || draft.conflict) return
        setBusy('rename')
        try {
          const next = await api('/accounts/rename', { method: 'POST',
            body: JSON.stringify({ accountId: draft.id, label, revision: draft.revision }) })
          setStatus(next); setDraft(null); setSaved(draft.id)
        } catch {
          // Refresh the document, but never silently retry an edit against a newer revision.
          let conflict = false
          try {
            const next = await api('/status')
            conflict = next.accounts?.revision !== draft.revision
            if (conflict) setStatus(next)
          } catch { /* Keep the unsaved draft available for retry. */ }
          setDraft({ ...draft, conflict, error: conflict ? 'labelConflict' : 'labelError' })
        } finally { setBusy('') }
      }
      const updateBalance = (key, entry) => setBalances(previous => {
        const next = new Map(previous)
        if (entry) next.set(key, entry)
        else next.delete(key)
        return next
      })
      const inspect = async account => {
        const key = accountKey(account)
        if (pending.current.has(key)) return
        const controller = new AbortController()
        pending.current.set(key, controller)
        const previous = balances.get(key)?.usage
        updateBalance(key, { loading: true, usage: previous })
        try {
          const result = await api('/accounts/usage', { signal: controller.signal, method: 'POST',
            body: JSON.stringify({ accountId: account.id, force: !!previous }) })
          if (controller.signal.aborted) return
          if (result.accountId !== account.id || !Array.isArray(result.usage?.rows)) throw new Error('Invalid balance')
          updateBalance(key, { usage: result.usage })
        } catch {
          if (!controller.signal.aborted) updateBalance(key, { failed: true, usage: previous })
        } finally {
          if (pending.current.get(key) === controller) pending.current.delete(key)
        }
      }
      return account => {
        const key = accountKey(account)
        const entry = account.active ? undefined : balances.get(key)
        const editing = draft?.id === account.id
        const actions = React.createElement(React.Fragment, null,
          React.createElement('button', { className: 'dshk-btn', type: 'button', disabled: !!busy || !!draft,
            onClick: () => { setSaved(''); setDraft({ id: account.id, label: account.label, revision }) } }, t('editLabel')),
          !account.active && React.createElement('button', { type: 'button', className: 'dshk-btn',
            disabled: !!busy || !!entry?.loading || account.state === 'unusable', onClick: () => inspect(account) },
            t(entry?.loading ? 'refreshingUsage' : entry?.usage ? 'refreshBalance' : 'checkBalance')),
          entry && !entry.loading && React.createElement('button', { type: 'button', className: 'dshk-btn',
            onClick: () => updateBalance(key) }, t('hideBalance')))
        const detail = React.createElement(React.Fragment, null,
          editing && React.createElement('form', { className: 'dshk-rename',
            onSubmit: event => { event.preventDefault(); return rename() },
            onKeyDown: event => { if (!busy && event.key === 'Escape') { event.stopPropagation(); setDraft(null) } } },
            React.createElement('input', { type: 'text', className: 'dshk-input', 'aria-label': t('labelInput'),
              autoFocus: true, maxLength: 320, autoComplete: 'off', value: draft.label, disabled: !!busy || !!draft.conflict,
              'aria-invalid': !!draft.invalid,
              onChange: event => {
                const label = event.target.value
                const invalid = !label.trim() || label.length > 320 || /[\u0000-\u001f\u007f-\u009f]/u.test(label)
                setDraft({ ...draft, label, invalid, error: invalid ? 'labelInvalid' : '' })
              } }),
            React.createElement('button', { type: 'submit', className: 'dshk-btn dshk-primary',
              disabled: !!busy || !!draft.invalid || !!draft.conflict || draft.label.trim() === account.label },
              t(busy === 'rename' ? 'saving' : 'saveLabel')),
            React.createElement('button', { type: 'button', className: 'dshk-btn', disabled: !!busy,
              onClick: () => setDraft(null) }, t('cancelLabel'))),
          editing && draft.error && React.createElement('div', { role: 'alert' }, t(draft.error)),
          saved === account.id && React.createElement('div', { role: 'status', className: 'dshk-label-saved' }, t('labelSaved')),
          entry?.failed && React.createElement('div', { role: 'alert' }, t('balanceFailed')),
          entry?.usage && balancePanel(t, entry.usage, alerts, t('usage')))
        return { actions, detail }
      }
    }

    const emptyFilters = { search: '', family: '', rate: '', stars: false }
    const modelRate = model => Number.isFinite(model.rateMultiplier) && model.rateMultiplier >= 0
      ? String(model.rateMultiplier) : 'unknown'

    function filterCatalog(models, filters) {
      const words = filters.search.trim().toLowerCase().split(/\s+/u).filter(Boolean)
      const matches = models.filter(model => {
        if (filters.stars && !model.favorite) return false
        if (filters.family && (model.family || 'other') !== filters.family) return false
        if (filters.rate && modelRate(model) !== filters.rate) return false
        const text = `${model.name} ${model.id}`.toLowerCase()
        return words.every(word => text.includes(word))
      })
      // Stable partition preserves the catalog's enabled/version ordering within each group.
      return matches.sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite))
    }

    function KiroSettings({ ctx, ns = NS, useSessions, close }) {
      const t = useMemo(() => translator(ctx, ns), [ctx, ns])
      // Resolve titles from the host's visible catalog only. No transcript, title
      // or workspace path is copied into the credit log or requested separately.
      const rows = useSessions?.(state => state.byId)
      const ids = useSessions?.(state => state.ids)
      const { sessionTitles, currentSessionId } = useMemo(() => {
        const sessionTitles = new Map()
        let currentSessionId
        for (const id of ids ?? []) {
          const row = rows?.[id]
          if (row?.retainedBy?.mainView > 0) currentSessionId = id
          const title = row?.title?.trim()
          if (title && title !== id) sessionTitles.set(id, title)
        }
        return { sessionTitles, currentSessionId }
      }, [ids, rows])
      const navigation = ctx.get?.('uiWorkspace')
      const openSession = typeof navigation?.openSession === 'function' ? id => {
        if (!sessionTitles.has(id)) return
        close?.()
        navigation.openSession(id)
      } : undefined
      const [status, setStatus] = useState(undefined)
      const [busy, setBusy] = useState('')
      const [error, setError] = useState('')
      const [method, setMethod] = useState('builder-id')
      const [fields, setFields] = useState({})
      const [authOpen, setAuthOpen] = useState(false)
      const [selectedMethod, setSelectedMethod] = useState(null)
      const [copiedAuthUrl, setCopiedAuthUrl] = useState(false)
      const [activeBalance, setActiveBalance] = useState(null)
      const [balanceRefresh, setBalanceRefresh] = useState(0)
      const lastRefresh = React.useRef(0)
      const lastIdentity = React.useRef(undefined)
      const [notice, setNotice] = useState('')
      // Set while the dialog is re-authenticating an existing account rather
      // than adding one; empty means the next login lands on a new account.
      const [targetAccountId, setTargetAccountId] = useState('')
      const showTurnCredits = useShowTurnCredits()

      const updateField = useCallback((name, value) => {
        setFields((current) => ({ ...current, [name]: value }))
      }, [])

      const load = useCallback(async () => {
        const next = await api('/status')
        setStatus(next)
        return next
      }, [])

      useEffect(() => {
        let active = true
        void load().catch((cause) => active && setError(cause.message))
        const timer = window.setInterval(() => {
          if (active && status?.login?.status === 'pending') {
            void load().catch((cause) => setError(cause.message))
          }
        }, 2000)
        return () => { active = false; window.clearInterval(timer) }
      }, [load, status?.login?.status])

      // Which credential is in force, not merely whether one is. Signing in from
      // a signed-out page changes `authenticated`, but importing a key while a
      // Kiro IDE credential is already present does not — and that is exactly
      // when the dialog must close and the usage card must be re-read.
      const accountList = Array.isArray(status?.accounts?.accounts) ? status.accounts.accounts : []
      const alerts = useQuotaAlerts()
      const alertSettings = useQuotaAlertSettings(t, alerts)
      const accountTools = useAccountTools(t, status, setStatus, busy, setBusy, alerts, setNotice)
      const activeAccount = accountList.find(account => account.active)
      const credentialKey = status?.authenticated
        ? [status.credentialSource, status.activeAccountId, activeAccount?.credentialRevision, status.authMethod, status.expiresAt].join('|')
        : ''
      const usage = activeBalance?.key === credentialKey ? activeBalance.value : undefined
      const usageError = activeBalance?.key === credentialKey ? activeBalance.error : ''

      useEffect(() => {
        if (credentialKey === '') return
        setAuthOpen(false)
        setSelectedMethod(null)
      }, [credentialKey])

      useEffect(() => {
        if (!status) return
        const changed = lastIdentity.current !== undefined && lastIdentity.current !== credentialKey
        lastIdentity.current = credentialKey
        if (changed) notifyQuotaChanged()
        if (!credentialKey) { setActiveBalance(null); return }
        const controller = new AbortController()
        const force = lastRefresh.current !== balanceRefresh
        lastRefresh.current = balanceRefresh
        const key = credentialKey
        setActiveBalance(previous => ({ key, loading: true, value: previous?.key === key ? previous.value : undefined }))
        void api('/usage', { method: force ? 'POST' : 'GET', signal: controller.signal }).then(value => {
          if (!controller.signal.aborted) setActiveBalance({ key, value })
        }).catch(cause => {
          if (!controller.signal.aborted) setActiveBalance(previous => ({ ...previous, loading: false, error: cause.message }))
        })
        return () => controller.abort()
      }, [credentialKey, balanceRefresh, !!status])

      useEffect(() => {
        if (notice === '') return undefined
        // A confirmation is news, not state: it clears itself rather than
        // lingering over a page the user has moved on from.
        const timer = window.setTimeout(() => setNotice(''), 8000)
        return () => window.clearTimeout(timer)
      }, [notice])

      const noticeFor = useCallback((next) => {
        const models = next?.verified?.models
        if (typeof models === 'number') return `${t('verified')} · ${models} ${t('verifiedModels')}`
        if (next?.verified?.refreshed) return t('verified')
        // Nothing was checked on the wire for this method, so the message says
        // only what happened: it was saved.
        return t('savedCredential')
      }, [t])

      const refreshUsage = useCallback(() => setBalanceRefresh(value => value + 1), [])

      const login = useCallback(async (requestedMethod) => {
        const activeMethod = typeof requestedMethod === 'string' ? requestedMethod : method
        setBusy('login'); setError('')
        const imported = activeMethod === 'refresh-token' || activeMethod === 'api-key' || activeMethod === 'external-idp'
        try {
          if (imported) {
            const payload = activeMethod === 'refresh-token'
              ? {
                  method: activeMethod,
                  refreshToken: fields.refreshToken,
                  region: fields.region,
                  profileArn: fields.profileArn,
                  clientId: fields.clientId,
                  clientSecret: fields.clientSecret,
                  startUrl: fields.startUrl,
                  // Empty means "derive": Builder ID and Identity Center
                  // credentials look alike, so the origin is stated, not guessed.
                  credentialSource: fields.credentialSource,
                  accountId: targetAccountId,
                }
              : activeMethod === 'api-key'
                ? { method: activeMethod, apiKey: fields.apiKey, region: fields.region, accountId: targetAccountId }
                : { method: activeMethod, credentials: fields.credentials, accountId: targetAccountId }
            const next = await api('/credentials/import', { method: 'POST', body: JSON.stringify(payload) })
            setStatus(next)
            // Close and confirm here rather than waiting on a derived state
            // change: re-importing the same kind of credential can leave every
            // observed field identical, and the dialog must still close.
            setAuthOpen(false)
            setSelectedMethod(null)
            // The secret has been stored server-side; keeping a copy in the page
            // only widens where it can leak.
            setFields((current) => ({
              ...current,
              apiKey: '',
              refreshToken: '',
              clientSecret: '',
              credentials: '',
            }))
            setNotice(noticeFor(next))
            refreshUsage()
            return
          }
          const flow = await api('/login', {
            method: 'POST',
            body: JSON.stringify({
              method: activeMethod,
              region: fields.region,
              startUrl: fields.startUrl,
              // Empty means "add an account"; a value re-authenticates that one.
              accountId: targetAccountId,
            }),
          })
          setStatus((current) => ({ ...current, login: flow }))
          await load()
        } catch (cause) { setError(cause.message) } finally { setBusy('') }
      }, [fields, load, method, noticeFor, refreshUsage, targetAccountId])

      const chooseMethod = useCallback((nextMethod) => {
        setMethod(nextMethod)
        setSelectedMethod(nextMethod)
        setError('')
        if (nextMethod === 'builder-id' || nextMethod === 'google' || nextMethod === 'github') {
          void login(nextMethod)
        }
      }, [login])

      // An account id means "sign this account in again"; no id adds one.
      const openAuth = useCallback((accountId) => {
        setTargetAccountId(typeof accountId === 'string' ? accountId : '')
        setError('')
        const pendingMethod = status?.login?.status === 'pending' ? status.login.method : null
        setSelectedMethod(pendingMethod)
        if (pendingMethod) setMethod(pendingMethod)
        setAuthOpen(true)
      }, [status?.login])

      const closeAuth = useCallback(() => {
        setTargetAccountId('')
        setAuthOpen(false)
      }, [])

      const activateAccount = useCallback(async (accountId) => {
        setBusy('accounts'); setError('')
        try {
          const next = await api('/accounts/activate', { method: 'POST', body: JSON.stringify({ accountId }) })
          setStatus(next)
        } catch (cause) { setError(cause.message) } finally { setBusy('') }
      }, [])

      const removeAccount = useCallback(async (account) => {
        // The service requires a replacement when the active account goes while
        // others remain, so the first remaining account takes over.
        const remaining = accountList.filter((candidate) => candidate.id !== account.id)
        if (typeof window.confirm === 'function' && !window.confirm(t('removeAccountConfirm'))) return
        setBusy('accounts'); setError('')
        try {
          const next = await api('/accounts/remove', {
            method: 'POST',
            body: JSON.stringify({
              accountId: account.id,
              ...account.active && remaining.length > 0 ? { replacementId: remaining[0].id } : {},
            }),
          })
          setStatus(next)
        } catch (cause) { setError(cause.message) } finally { setBusy('') }
      }, [accountList, t])

      useEffect(() => {
        if (!authOpen) return undefined
        const closeOnEscape = (event) => { if (event.key === 'Escape') closeAuth() }
        window.addEventListener('keydown', closeOnEscape)
        return () => window.removeEventListener('keydown', closeOnEscape)
      }, [authOpen, closeAuth])

      const backToMethods = useCallback(() => {
        setSelectedMethod(null)
        setError('')
      }, [])

      const cancelLogin = useCallback(async () => {
        setBusy('cancel'); setError('')
        try {
          setStatus(await api('/login/cancel', { method: 'POST' }))
          setSelectedMethod(null)
        } catch (cause) { setError(cause.message) } finally { setBusy('') }
      }, [])

      const copyAuthorizationUrl = useCallback(async () => {
        const url = status?.login?.authUrl
        if (typeof url !== 'string') return
        try {
          await navigator.clipboard.writeText(url)
        } catch {
          const input = document.createElement('textarea')
          input.value = url
          input.style.position = 'fixed'
          input.style.opacity = '0'
          document.body.appendChild(input)
          input.select()
          document.execCommand('copy')
          input.remove()
        }
        setCopiedAuthUrl(true)
      }, [status?.login?.authUrl])

      useEffect(() => {
        setCopiedAuthUrl(false)
      }, [status?.login?.authUrl])

      const logout = useCallback(async () => {
        setBusy('logout'); setError('')
        try { setStatus(await api('/logout', { method: 'POST' })) }
        catch (cause) { setError(cause.message) } finally { setBusy('') }
      }, [])

      // The context ceiling is a profile row, so it round-trips through the Host
      // rather than a settings page of its own.
      const [cap, setCap] = useState('')
      const [capBusy, setCapBusy] = useState(false)
      const capValue = status?.contextWindowCap
      useEffect(() => {
        setCap(capValue === undefined || capValue === null ? '' : String(capValue))
      }, [capValue])

      const applyCap = useCallback(async () => {
        setCapBusy(true); setError('')
        try {
          const trimmed = cap.trim()
          const value = trimmed.length === 0 ? null : Number(trimmed)
          if (value !== null && (!Number.isInteger(value) || value <= 0)) throw new Error(t('maxContextInvalid'))
          setStatus(await api('/context', { method: 'POST', body: JSON.stringify({ maxContextWindow: value }) }))
        } catch (cause) { setError(cause.message) } finally { setCapBusy(false) }
      }, [cap, t])

      const [filters, setFilters] = useState(emptyFilters)
      const [modelError, setModelError] = useState('')
      const [starNotice, setStarNotice] = useState('')
      const starFilter = React.useRef(null)
      const refresh = useCallback(async () => {
        setModelError(''); setStarNotice('')
        setBusy('models'); setError('')
        try {
          const models = await api('/models/refresh', { method: 'POST' })
          setStatus((current) => ({ ...current, models }))
        } catch (cause) { setModelError(`${t('modelRefreshFailed')} ${cause.message}`) } finally { setBusy('') }
      }, [t])

      const saveModelChange = useCallback(async (path, body, onSaved) => {
        setBusy('models-save'); setModelError(''); setStarNotice('')
        try {
          const models = await api(path, { method: 'POST', body: JSON.stringify(body) })
          setStatus((current) => ({ ...current, models }))
          onSaved?.()
        } catch { setModelError(t('modelSaveFailed')) } finally { setBusy('') }
      }, [t])

      const flow = status?.login
      const catalog = status?.models
      const models = Array.isArray(catalog?.models) ? catalog.models : []
      const enabledModelIds = models.filter((model) => model.enabled).map((model) => model.id)
      const visible = filterCatalog(models, filters)
      const filtering = filters.stars || filters.search.trim() || filters.family || filters.rate
      const families = [...new Set(models.map(model => model.family || 'other'))].sort()
      const rates = [...new Set(models.map(modelRate))].sort((a, b) =>
        a === 'unknown' ? 1 : b === 'unknown' ? -1 : Number(a) - Number(b))
      const selectFilter = (key, label, all, values, describe) => React.createElement('select', {
        'aria-label': t(label), value: filters[key],
        onChange: event => setFilters({ ...filters, [key]: event.target.value }),
      }, React.createElement('option', { value: '' }, t(all)),
      // Keep a stale filter visible on catalog refresh instead of silently broadening a batch edit.
      [...new Set([...values, filters[key]])].filter(Boolean).map(value =>
        React.createElement('option', { key: value, value }, describe(value))))
      const setEnabled = (targets, enabled) => {
        if (!targets.length) return
        const ids = new Set(enabledModelIds)
        for (const model of targets) {
          if (enabled) ids.add(model.id)
          else ids.delete(model.id)
        }
        return saveModelChange('/models', { enabledModelIds: [...ids], scopeModelIds: targets.map(model => model.id) })
      }
      const accountLabel = status?.credentialSource === 'dsh'
        ? t('managed')
        : status?.credentialSource === 'kiro' ? t('external') : t('signedOut')
      const importMethod = method === 'refresh-token' || method === 'api-key' || method === 'external-idp'
      const loginLabel = importMethod ? t('import') : t('login')
      const field = (name, label, options = {}) => React.createElement('label', {
        className: `dshk-field${options.wide ? ' dshk-field-wide' : ''}`,
      },
      React.createElement('span', null, label),
      options.choices
        ? React.createElement('select', {
            className: 'dshk-input',
            value: fields[name] || options.choices[0].value,
            onChange: (event) => updateField(name, event.target.value),
          }, options.choices.map((choice) => React.createElement('option', {
            key: choice.value, value: choice.value,
          }, choice.label)))
        : options.textarea
        ? React.createElement('textarea', {
            className: 'dshk-input',
            value: fields[name] || '',
            placeholder: options.placeholder,
            onChange: (event) => updateField(name, event.target.value),
          })
        : React.createElement('input', {
            className: 'dshk-input',
            type: options.secret ? 'password' : 'text',
            value: fields[name] || '',
            placeholder: options.placeholder,
            autoComplete: options.secret ? 'off' : undefined,
            onChange: (event) => updateField(name, event.target.value),
          }))

      const loginFields = method === 'idc'
        ? [
            field('startUrl', t('startUrl'), { wide: true, placeholder: 'https://example.awsapps.com/start' }),
            field('region', t('region'), { placeholder: 'us-east-1' }),
          ]
        : method === 'builder-id'
          ? [field('region', t('region'), { placeholder: 'us-east-1' })]
          : method === 'refresh-token'
            ? [
                field('refreshToken', t('refreshToken'), { wide: true, textarea: true, secret: true }),
                field('credentialSource', t('credentialSource'), {
                  wide: true,
                  choices: [
                    { value: '', label: t('credentialSourceAuto') },
                    { value: 'imported', label: t('credentialSourceKiro') },
                    { value: 'builder-id', label: t('builderId') },
                    { value: 'idc', label: t('idc') },
                  ],
                }),
                field('profileArn', t('profileArn'), { wide: true, placeholder: 'arn:aws:codewhisperer:…:profile/…' }),
                field('region', t('region'), { placeholder: 'us-east-1' }),
                field('startUrl', t('startUrl'), { placeholder: 'https://example.awsapps.com/start' }),
                field('clientId', t('clientId'), { secret: true }),
                field('clientSecret', t('clientSecret'), { secret: true }),
              ]
            : method === 'api-key'
              ? [
                  field('apiKey', t('apiKey'), { wide: true, secret: true }),
                  field('region', t('region'), { placeholder: 'us-east-1' }),
                ]
              : method === 'external-idp'
                ? [field('credentials', t('credentialJson'), { wide: true, textarea: true, secret: true })]
                : []

      const methodChoices = [
        { id: 'builder-id', icon: 'AWS', title: t('builderId'), description: t('builderDesc'), recommended: true },
        { id: 'idc', icon: 'SSO', title: t('idc'), description: t('idcDesc') },
        { id: 'google', icon: 'G', title: t('google'), description: t('googleDesc') },
        { id: 'github', icon: 'GH', title: t('github'), description: t('githubDesc') },
        { id: 'refresh-token', icon: '↻', title: t('refreshToken'), description: t('refreshDesc') },
        { id: 'api-key', icon: 'KEY', title: t('apiKey'), description: t('apiDesc') },
        { id: 'external-idp', icon: '{}', title: t('externalIdp'), description: t('externalDesc') },
      ]
      const selectedChoice = methodChoices.find((choice) => choice.id === method)
      const chooser = React.createElement(React.Fragment, null,
        React.createElement('p', { className: 'dshk-chooser-copy' }, t('chooseMethod')),
        React.createElement('div', { className: 'dshk-methods' }, methodChoices.map((choice) =>
          React.createElement('button', {
            className: 'dshk-method',
            type: 'button',
            key: choice.id,
            disabled: !!busy,
            onClick: () => chooseMethod(choice.id),
          },
          React.createElement('span', { className: 'dshk-method-icon', 'aria-hidden': 'true' }, choice.icon),
          React.createElement('span', { className: 'dshk-method-main' },
            React.createElement('span', { className: 'dshk-method-title' },
              choice.title,
              choice.recommended && React.createElement('span', { className: 'dshk-badge' }, t('recommended'))),
            React.createElement('span', { className: 'dshk-method-desc' }, choice.description)),
          React.createElement('span', { className: 'dshk-chevron', 'aria-hidden': 'true' }, '›')))))

      const authorizationControls = typeof flow?.authUrl === 'string'
        ? React.createElement('div', { className: 'dshk-auth-url' },
            React.createElement('div', { className: 'dshk-auth-url-label' }, t('authorizationUrl')),
            React.createElement('div', { className: 'dshk-auth-url-row' },
              React.createElement('input', {
                className: 'dshk-input', value: flow.authUrl, readOnly: true,
                onFocus: (event) => event.target.select(),
              }),
              React.createElement('button', {
                className: 'dshk-btn', type: 'button', onClick: copyAuthorizationUrl,
              }, copiedAuthUrl ? t('copied') : t('copy')),
              React.createElement('a', {
                className: 'dshk-btn dshk-primary', href: flow.authUrl, target: '_blank', rel: 'noopener noreferrer',
              }, t('openBrowser'))))
        : null

      const pendingFlow = flow?.status === 'pending'
        ? React.createElement(React.Fragment, null,
            React.createElement('div', { className: 'dshk-step-head' },
              React.createElement('button', {
                className: 'dshk-btn dshk-back', type: 'button', disabled: !!busy, onClick: cancelLogin,
              }, `‹ ${t('back')}`),
              React.createElement('div', { className: 'dshk-step-title' },
                methodChoices.find((choice) => choice.id === flow.method)?.title || flow.method)),
            React.createElement('div', { className: 'dshk-code' },
              t('code'), React.createElement('strong', null, flow.userCode),
              React.createElement('div', { className: 'dshk-meta' }, t('pending')),
              authorizationControls),
            error && React.createElement('div', { className: 'dshk-error' }, error))
        : null

      const methodForm = React.createElement(React.Fragment, null,
        React.createElement('div', { className: 'dshk-step-head' },
          React.createElement('button', {
            className: 'dshk-btn dshk-back', type: 'button', disabled: !!busy, onClick: backToMethods,
          }, `‹ ${t('back')}`),
          React.createElement('div', { className: 'dshk-step-title' }, selectedChoice?.title || t('connectTitle'))),
        loginFields.length > 0 && React.createElement('div', { className: 'dshk-grid' }, loginFields),
        React.createElement('div', { className: 'dshk-actions', style: { marginTop: '14px' } },
          React.createElement('button', {
            className: 'dshk-btn dshk-primary', disabled: !!busy, onClick: () => login(method),
          }, busy === 'login' ? t('signingIn') : loginLabel)),
        flow?.status === 'error' && React.createElement('div', { className: 'dshk-error' }, flow.error),
        error && React.createElement('div', { className: 'dshk-error' }, error))

      const authContent = pendingFlow
        ?? (busy === 'login' && (method === 'builder-id' || method === 'google' || method === 'github')
          ? React.createElement('div', { className: 'dshk-working' }, t('signingIn'))
          : selectedMethod === null ? chooser : methodForm)

      return React.createElement('div', { className: 'dshk-wrap' },
        React.createElement('h2', { className: 'dshk-title' },
          React.createElement(KiroLogo),
          t('title')),
        React.createElement('p', { className: 'dshk-desc' }, t('description')),
        React.createElement('section', { className: 'dshk-card' },
          React.createElement('div', { className: 'dshk-head' },
            React.createElement('div', { className: 'dshk-heading' }, t('account')),
            React.createElement('div', { className: 'dshk-actions' },
              // Reachable while signed in too: a second account is added
              // rather than replacing the one in use.
              React.createElement('button', {
                className: 'dshk-btn dshk-primary', disabled: !!busy, onClick: () => openAuth(''),
              }, accountList.length > 0
                ? t('addAccount')
                : status?.authenticated ? t('connectManaged') : t('connectKiro')),
              status?.authenticated && React.createElement('button', {
                className: 'dshk-btn', disabled: !!busy || !!activeBalance?.loading, onClick: refreshUsage,
              }, activeBalance?.loading ? t('refreshingUsage') : t('refreshUsage')),
              status?.credentialSource === 'dsh' && React.createElement('button', {
                className: 'dshk-btn', disabled: !!busy, onClick: logout,
              }, accountList.length > 1 ? t('signOutAll') : t('logout')))),
          React.createElement('div', { className: 'dshk-status' },
            React.createElement('span', { className: `dshk-dot${status?.authenticated ? ' dshk-dot-on' : ''}` }),
            React.createElement('span', null, accountLabel),
            status?.region && React.createElement('span', null, `· ${status.region}`)),
          accountList.length > 0 && React.createElement(React.Fragment, null,
            React.createElement('div', { className: 'dshk-accounts' }, accountList.map((account) => {
              const tools = accountTools(account)
              return React.createElement('div', {
                className: `dshk-account${account.active ? ' dshk-account-active' : ''}`, key: account.id,
              },
              React.createElement('div', { className: 'dshk-account-text' },
                React.createElement('span', { className: 'dshk-account-name' },
                  creditAccountLabel(t, accountList, account.id),
                  account.active && React.createElement('span', { className: 'dshk-badge' }, t('activeAccount'))),
                React.createElement('span', { className: 'dshk-account-sub' },
                  [
                    account.authMethod,
                    account.region,
                    account.state === 'ready'
                      ? t('accountReady')
                      : account.state === 'refresh-required' ? t('accountNeedsRefresh') : t('accountNeedsLogin'),
                  ].filter(Boolean).join(' · '))),
              React.createElement('div', { className: 'dshk-account-actions' },
                tools.actions,
                !account.active && React.createElement('button', {
                  className: 'dshk-btn', type: 'button', disabled: !!busy,
                  onClick: () => activateAccount(account.id),
                }, t('useAccount')),
                React.createElement('button', {
                  className: 'dshk-btn', type: 'button', disabled: !!busy,
                  onClick: () => openAuth(account.id),
                }, t('reconnect')),
                React.createElement('button', {
                  className: 'dshk-btn dshk-danger', type: 'button', disabled: !!busy,
                  onClick: () => removeAccount(account),
                }, t('removeAccount'))),
              tools.detail,
              account.active && usage && balancePanel(t, usage, alerts, t('usage')))
            })),
            React.createElement('div', { className: 'dshk-meta' }, t('accountsHint'))),
          status?.authenticated && React.createElement('div', { className: 'dshk-meta dshk-details' },
            status.authMethod && `${t('authMethod')}: ${status.authMethod}`,
            status.authMethod && status.profileArn && ' · ',
            status.profileArn && `${t('profile')}: ${status.profileArn}`),
          status?.credentialSource === 'kiro' && React.createElement('div', {
            className: 'dshk-meta dshk-details',
          }, t('externalHint')),
          status?.authenticated && !activeAccount && usage && balancePanel(t, usage, alerts, t('usage')),
          alertSettings,
          React.createElement('label', { className: 'dshk-pref' },
            React.createElement('input', {
              className: 'dshk-check',
              type: 'checkbox',
              checked: showTurnCredits,
              onChange: (event) => writeShowTurnCredits(event.target.checked),
            }),
            React.createElement('span', { className: 'dshk-pref-text' },
              React.createElement('span', { className: 'dshk-pref-title' }, t('showTurnCredits')),
              React.createElement('span', { className: 'dshk-pref-hint' }, t('showTurnCreditsHint')))),
          notice && React.createElement('div', { className: 'dshk-notice', role: 'status' }, notice),
          usageError && React.createElement('div', { className: 'dshk-error' }, usageError),
          error && React.createElement('div', { className: 'dshk-error' }, error)),
        React.createElement(KiroCreditStats, { t, accounts: accountList, sessionTitles, currentSessionId, openSession }),
        React.createElement('section', { className: 'dshk-card' },
          React.createElement('div', { className: 'dshk-head' },
            React.createElement('div', null,
              React.createElement('div', { className: 'dshk-heading' }, t('models')),
              React.createElement('div', { className: 'dshk-meta' }, catalog?.source === 'live' ? t('live') : t('configured'))),
            React.createElement('button', { className: 'dshk-btn dshk-primary', disabled: !!busy || !status?.authenticated, onClick: refresh }, busy === 'models' ? t('refreshing') : t('refresh'))),
          modelError && React.createElement('div', { className: 'dshk-model-alert', role: 'alert' }, modelError),
          React.createElement('div', { className: 'dshk-context' },
            React.createElement('span', { className: 'dshk-context-label' }, t('maxContext')),
            React.createElement('input', {
              className: 'dshk-input dshk-context-input', inputMode: 'numeric', value: cap,
              placeholder: t('maxContextAuto'), 'aria-label': t('maxContext'),
              onChange: (event) => setCap(event.target.value),
              onKeyDown: (event) => { if (event.key === 'Enter') void applyCap() },
            }),
            React.createElement('button', {
              className: 'dshk-btn', type: 'button', disabled: !!busy, onClick: () => { void applyCap() },
            }, capBusy ? t('saving') : t('apply')),
            React.createElement('span', { className: 'dshk-context-hint' }, t('maxContextHint'))),
          models.length === 0 ? React.createElement('div', { className: 'dshk-empty' }, t('noModels'))
          : React.createElement('div', { className: 'dshk-browser' },
          React.createElement('div', { className: 'dshk-model-filters' },
            React.createElement('input', {
              type: 'search', value: filters.search, placeholder: t('searchModels'), 'aria-label': t('searchModels'),
              onChange: event => setFilters({ ...filters, search: event.target.value }),
            }),
            selectFilter('family', 'modelFamily', 'allFamilies', families, value => value === 'other' ? t('otherFamily') : value),
            selectFilter('rate', 'rate', 'allRates', rates, value => value === 'unknown' ? t('unknownRate') : `${value}x`),
            React.createElement('button', { ref: starFilter, type: 'button', 'aria-pressed': filters.stars,
              onClick: () => setFilters({ ...filters, stars: !filters.stars }) }, t('onlyStars'))),
          React.createElement('div', { className: 'dshk-model-tools' },
            React.createElement('button', {
              className: 'dshk-link-btn', type: 'button', disabled: !!busy || visible.every(model => model.enabled),
              onClick: () => setEnabled(visible, true),
            }, filtering ? `${t('enableShown')} (${visible.length})` : t('selectAll')),
            React.createElement('button', {
              className: 'dshk-link-btn', type: 'button', disabled: !!busy || visible.every(model => !model.enabled),
              onClick: () => setEnabled(visible, false),
            }, filtering ? `${t('disableShown')} (${visible.length})` : t('deselectAll')),
            filtering && React.createElement('button', { type: 'button', className: 'dshk-link-btn',
              onClick: () => setFilters(emptyFilters) }, t('clearFilters')),
            React.createElement('span', { className: 'dshk-selected-count', role: 'status' },
              busy === 'models-save' ? t('saving') : [filtering && t('matched').replace('{count}', String(visible.length)),
                `${t('catalogEnabled')} ${enabledModelIds.length}/${models.length}`].filter(Boolean).join(' · '))),
          React.createElement('div', { role: 'status', className: 'dshk-model-note' }, starNotice || t('starHint')),
          visible.length === 0
            ? React.createElement('div', { className: 'dshk-empty' },
                t(filters.stars && !models.some(model => model.favorite) ? 'emptyStars' : 'noMatches'))
            : React.createElement('div', { className: 'dshk-list' }, visible.map((model) => {
                const context = formatTokens(model.contextWindow)
                const output = formatTokens(model.maxTokens)
                const rate = modelRate(model)
                const starLabel = t(model.favorite ? 'unstarModel' : 'starModel').replace('{model}', model.name || model.id)
                const metadata = [
                  model.id,
                  context && `${t('context')} ${context}`,
                  output && `${t('output')} ${output}`,
                  `${t('reasoning')}: ${(model.reasoningEfforts || ['off']).join('/')}${model.defaultReasoningEffort ? ` (${t('default')} ${model.defaultReasoningEffort})` : ''}`,
                ].filter(Boolean).join(' · ')
                return React.createElement('div', { className: 'dshk-model', key: model.id },
                React.createElement('label', { className: model.enabled ? undefined : 'dshk-model-off' },
                React.createElement('input', {
                  className: 'dshk-check', type: 'checkbox', checked: !!model.enabled, disabled: !!busy,
                  onChange: (event) => setEnabled([model], event.target.checked),
                }),
                React.createElement('span', { className: 'dshk-model-text' },
                  React.createElement('span', { className: 'dshk-model-head' },
                    React.createElement('span', { className: 'dshk-model-name' }, model.name || model.id),
                    rate !== 'unknown' && React.createElement('span', {
                      className: 'dshk-rate',
                      title: `${model.rateUnit || 'Credit'} ${t('rate')}`,
                    }, `${rate}x`)),
                  React.createElement('span', { className: 'dshk-model-sub', title: metadata }, metadata))),
                React.createElement('button', {
                  type: 'button', className: 'dshk-model-star', 'aria-disabled': !!busy, title: starLabel,
                  'aria-label': starLabel, 'aria-pressed': !!model.favorite,
                  onClick: event => {
                    if (busy) return
                    const trigger = event?.currentTarget
                    return saveModelChange('/models/favorite', { id: model.id, favorite: !model.favorite }, () => {
                      setStarNotice(t(model.favorite ? 'unstarred' : 'starred').replace('{model}', model.name || model.id))
                      if (filters.stars && model.favorite && trigger && trigger.ownerDocument.activeElement === trigger) {
                        starFilter.current?.focus()
                      }
                    })
                  },
                }, React.createElement('svg', { width: 17, height: 17, viewBox: '0 0 24 24', stroke: 'currentColor',
                  strokeWidth: 1.7, strokeLinejoin: 'round', fill: model.favorite ? 'currentColor' : 'none', 'aria-hidden': true },
                  React.createElement('path', { d: 'M12 2.5 15 9l7 .8-5.1 4.8 1.4 6.9L12 18l-6.3 3.5 1.4-6.9L2 9.8 9 9Z' }))))
              })))),
        authOpen && React.createElement('div', {
          className: 'dshk-overlay',
          role: 'presentation',
          onMouseDown: (event) => { if (event.target === event.currentTarget) closeAuth() },
        },
        React.createElement('div', {
          className: 'dshk-modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('connectTitle'),
        },
        React.createElement('div', { className: 'dshk-modal-head' },
          React.createElement('div', { className: 'dshk-modal-title' }, React.createElement(KiroLogo), t('connectTitle')),
          React.createElement('button', {
            className: 'dshk-close', type: 'button', onClick: closeAuth, 'aria-label': t('close'), title: t('close'),
          }, '×')),
        React.createElement('div', { className: 'dshk-modal-body' }, authContent))))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        if (typeof ctx.effect === 'function') ctx.effect(() => installStyle())
        else installStyle()
        // The observer and its scope belong to this plugin's lifetime: an
        // undisposed one keeps watching the DOM after an unload or reload.
        if (typeof ctx.effect === 'function') {
          ctx.effect(() => installNavIcon())
        } else {
          if (window.__kiroNavIconDispose) window.__kiroNavIconDispose()
          window.__kiroNavIconDispose = installNavIcon()
        }
        let activeNs = NS
        if (ctx.locale && typeof ctx.locale.register === 'function') {
          let dispose
          try {
            dispose = ctx.locale.register(NS, { en, zh })
          } catch {
            activeNs = `${NS}-${Date.now().toString(36)}`
            dispose = ctx.locale.register(activeNs, { en, zh })
          }
          if (typeof ctx.effect === 'function' && typeof dispose === 'function') {
            ctx.effect(() => dispose)
          }
        }
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'kiro',
          order: 12,
          label: () => 'Kiro',
        }, props => React.createElement(KiroSettings, { ...props, ctx, ns: activeNs })))
        ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({
          name: 'conversation.chat.assistant-actions',
          id: 'kiro-turn-credits',
          order: 120,
        }, (props) => React.createElement(KiroTurnCredits, { ...props, ctx, ns: activeNs })))
        // The quota the account is actually spending belongs beside the control
        // that spends it, the way the Antigravity and Codex plugins show theirs.
        // The chip answers "what is left of the plan this session is spending",
        // so it needs the session's own selection to know whether that is Kiro.
        // A host without that service (or without `inject` at all) registers the
        // seat without a directory, and the chip then stays invisible rather
        // than guessing which route the session is on.
        const registerQuota = (host) => {
          const directoryFor = host.modelDirectories?.directoryFor
          host.slots.inject('conversation.input.right', () => host.slots.register({
            name: 'conversation.input.right',
            id: 'kiro-quota',
            order: 20,
            locale: activeNs,
            ...typeof directoryFor !== 'function' ? {} : {
              inject: (sessionId) => ({ directory: host.modelDirectories.directoryFor(sessionId).store }),
            },
          }, (props) => React.createElement(KiroQuota, { ...props, ctx, ns: activeNs })))
        }
        if (typeof ctx.inject === 'function') ctx.inject(['slots', 'modelDirectories'], registerQuota)
        else registerQuota(ctx)
      },
    }
  },
})
