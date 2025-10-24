# API Configuration 重构总结

## 更改概述

将 SDK 的 `apiBaseUrl` 从可选参数改为必需参数，并将 SDK 和 Admin 项目的 API 配置分离。

## 主要更改

### 1. SDK 部分 (`packages/sdk/`)

#### 类型定义更新

- **`src/types/components/transaction-layout.ts`**: 将 `apiBaseUrl` 从可选改为必需
- **`src/types/hooks/useAppAssets.ts`**: `baseUrl` 改为必需
- **`src/types/hooks/useVaultAssets.ts`**: `baseUrl` 改为必需
- **`src/types/hooks/useWithdrawBalances.ts`**: `baseUrl` 改为必需

#### 组件更新

- **`src/components/TransactionLayout.tsx`**:
  - 移除 `requireApiBaseUrl` 的使用
  - 直接使用传入的 `apiBaseUrl` prop

#### Hooks 更新

- **`src/hooks/useAppAssets.ts`**: 移除 `requireApiBaseUrl`，直接使用 options 中的 `baseUrl`
- **`src/hooks/useVaultAssets.ts`**: 移除 `requireApiBaseUrl`，直接使用 options 中的 `baseUrl`
- **`src/hooks/useDepositExecutor.ts`**: `apiBaseUrl` 改为必需参数
- **`src/hooks/useWithdrawBalances.ts`**: 移除 `requireApiBaseUrl`，直接使用 options 中的 `baseUrl`

#### API 层更新

- **`src/lib/api.ts`**:

  - 移除 `requireApiBaseUrl` import
  - 所有 API 函数的 `baseUrl` 参数改为必需
  - `getClient` 函数直接接受必需的 `baseUrl` 参数

- **`src/lib/chains.ts`**:
  - 移除 `requireApiBaseUrl` import
  - `ResolveOptions` 的 `baseUrl` 改为必需
  - `resolveAvailableWagmiChains` 函数参数改为必需

#### 导出更新

- **`src/index.ts`**: 移除了以下导出：
  - `API_URL_ENV_KEY`
  - `resolveApiBaseUrl`
  - `requireApiBaseUrl`
  - `resolveEnvApiBaseUrl`

### 2. Admin 项目部分 (`apps/admin/`)

#### 新文件

- **`src/lib/env.ts`**: 新增环境变量解析工具函数
  ```typescript
  export function resolveAdminApiBaseUrl(): string {
    if (import.meta.env.VITE_ADMIN_API_BASE_URL) {
      return String(import.meta.env.VITE_ADMIN_API_BASE_URL).trim();
    }
    return "https://api.goose.farm";
  }
  ```

#### API 层更新

- **`src/lib/adminApi.ts`**:
  - 移除 SDK 的 `resolveApiBaseUrl` 和 `requireApiBaseUrl` 依赖
  - 使用本地的 `resolveAdminApiBaseUrl` 函数

#### 组件和 Hooks 更新

所有使用 SDK `resolveApiBaseUrl` 的文件都改为使用本地的 `resolveAdminApiBaseUrl`：

- `src/context/AdminAuthContext.tsx`
- `src/pages/CreateApp.tsx`
- `src/hooks/useAdminAppDetail.ts`
- `src/hooks/useAdminAppInfo.ts`
- `src/providers/AppProviders.tsx`

#### SDK 预览组件更新

- **`src/components/AppSdkPreview.tsx`**:
  - 为 `<Deposit>` 组件传入 `apiBaseUrl="https://api.goose.farm"`

### 3. 环境变量配置

#### Admin 项目环境变量

在 `apps/admin/` 目录下需要设置：

```bash
VITE_ADMIN_API_BASE_URL=https://api.goose.farm
```

**注意**: `.env` 文件被 gitignore，可以参考设置方式。

### 4. 文档更新

- **`README.md`**:
  - 更新了 SDK 使用示例，明确标注 `apiBaseUrl` 为必需参数
  - 添加了 Admin 项目配置说明
  - 说明了两个 API 配置的独立性

## 重构目标达成

✅ 去掉了 `requireApiBaseUrl` 逻辑  
✅ `apiBaseUrl` 现在是 `<Deposit>` 和 `<Withdraw>` 的必需 prop  
✅ 示例中使用 `https://api.goose.farm`  
✅ Admin 项目使用独立的环境变量 `VITE_ADMIN_API_BASE_URL`  
✅ SDK 和 Admin 的 API 配置完全分离  
✅ 所有类型检查通过  
✅ 无 linter 错误

## 使用指南

### SDK 使用方式

```tsx
import { Deposit, Withdraw } from "cycle-unit";

// apiBaseUrl 是必需的
<Deposit
  apiBaseUrl="https://api.goose.farm"
  appId="your-app-id"
  vaultChainId={11155111}
  vaultContract="0x..."
/>

<Withdraw
  apiBaseUrl="https://api.goose.farm"
  appId="your-app-id"
  vaultChainId={11155111}
/>
```

### Admin 项目配置

在 `apps/admin/.env` 中设置：

```
VITE_ADMIN_API_BASE_URL=https://api.goose.farm
```

这样 SDK 的 `apiBaseUrl` 和 Admin 的后端 API 就完全独立了。
