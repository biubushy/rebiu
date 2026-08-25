// Developed by biubushy in 2026-08. https://github.com/biubushy/rebiu
/** 生成 HTTP MCP 客户端 JSON；url 与页面「本机调用地址」共用 resolveMcpPublicUrl。 */

const BEARER_PLACEHOLDER = "YOUR_API_KEY";

export function resolveMcpPublicUrl(publicBaseUrl: string | null, pageOrigin: string): string {
  if (publicBaseUrl?.trim()) {
    return publicBaseUrl.trim();
  }
  try {
    const url = new URL(pageOrigin);
    url.pathname = "/mcp";
    url.search = "";
    url.hash = "";
    return url.toString();
  } catch {
    return "http://127.0.0.1:8080/mcp";
  }
}

export function buildMcpClientConfigJson(mcpUrl: string, bearerPlaceholder = BEARER_PLACEHOLDER): string {
  return JSON.stringify(
    {
      mcpServers: {
        rebiu: {
          url: mcpUrl,
          headers: {
            Authorization: `Bearer ${bearerPlaceholder}`,
          },
        },
      },
    },
    null,
    2,
  );
}
