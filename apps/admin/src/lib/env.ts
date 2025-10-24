/**
 * 解析 Admin 项目后端 API 的 base URL
 * 从环境变量 VITE_ADMIN_API_BASE_URL 读取
 */
export function resolveAdminApiBaseUrl(): string {
  if (import.meta.env.VITE_ADMIN_API_BASE_URL) {
    return String(import.meta.env.VITE_ADMIN_API_BASE_URL).trim();
  }
  // 默认值
  return "https://api.goose.farm";
}
