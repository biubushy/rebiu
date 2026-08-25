// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu

export default {

  title: "API Key",

  subtitle: "Create and manage knowledge base access keys",

  create: "Create API Key",

  createModalTitle: "Create API Key",

  rateLimitLabel: "Requests per minute",

  rateLimitPlaceholder: "Leave empty for system default",

  rateLimitValue: "Limit {{limit}}/min",

  lastUsed: "Last used {{time}}",

  lastUsedNever: "Never used",

  statusEnabled: "Enabled",

  statusDisabled: "Disabled",

  disable: "Disable",

  enable: "Enable",

  disabledSuccess: "Disabled",

  enabledSuccess: "Enabled",

  toggleFailed: "Failed to update status",

  revokeTitle: "Revoke API Key",

  revokeConfirm: "Revoke",

  newKeyBanner: "New Key created (shown once)",

  copyKey: "Copy Key",

  empty: "No API Keys yet. After creation you will see prefix and request stats.",

  prefix: "Prefix {{prefix}}",

  requestCount: "Requests {{count}}",

  revoked: "Revoked",

  revokedSuccess: "Revoked",

  namePlaceholder: "e.g. production",

  revokeDescription:
    "Revoke <strong>{{name}}</strong>? The key is permanently invalidated and cannot be re-enabled.",

} as const;
