// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  title: "API Key",

  subtitle: "创建与管理知识库访问密钥",

  create: "创建 API Key",

  createModalTitle: "创建 API Key",

  rateLimitLabel: "每分钟请求上限",

  rateLimitPlaceholder: "留空使用系统默认",

  rateLimitValue: "限流 {{limit}}/分钟",

  lastUsed: "最近使用 {{time}}",

  lastUsedNever: "尚未使用",

  statusEnabled: "已启用",

  statusDisabled: "已禁用",

  disable: "禁用",

  enable: "启用",

  disabledSuccess: "已禁用",

  enabledSuccess: "已启用",

  toggleFailed: "状态更新失败",

  revokeTitle: "撤销 API Key",

  revokeConfirm: "确认撤销",

  newKeyBanner: "新 Key 已创建（仅显示一次）",

  copyKey: "复制 Key",

  empty: "暂无 API Key。创建后将显示前缀与请求统计。",

  prefix: "前缀 {{prefix}}",

  requestCount: "请求数 {{count}}",

  revoked: "已撤销",

  revokedSuccess: "已撤销",

  namePlaceholder: "例如：生产环境",

  revokeDescription: "确定撤销 <strong>{{name}}</strong>？撤销后该密钥永久失效，无法通过启用恢复。",

} as const;
