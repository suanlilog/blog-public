# 算栗工坊

算栗工坊的博客网站，使用 Next.js、React 和 TypeScript 构建。

## 管理后台

管理员通过 `/admin` 使用 GitHub 登录。上线前请按[配置指南](docs/content-and-deployment.md#启用独立管理后台)设置管理员账号、OAuth 和 GitHub App 凭据。前台不展示管理入口。

## 环境要求

- Node.js 22
- pnpm

## 本地开发

```bash
pnpm install
pnpm dev
```

开发服务器默认运行在 `http://localhost:2025`。

## 构建和运行

```bash
pnpm build
pnpm start
```

正式构建会先同步 `blog-content` 中的内容，再执行 Next.js 构建。需要覆盖同步目标时，可以设置：

```text
CONTENT_GITHUB_OWNER
CONTENT_GITHUB_REPO
CONTENT_GITHUB_BRANCH
```

## 其他命令

```bash
pnpm test          # 验证后台权限和网站分享
pnpm sync:content  # 只同步内容仓库
pnpm svg           # 生成 SVG 索引
pnpm build:cf      # 构建 Cloudflare 版本
pnpm preview       # 预览 Cloudflare 构建结果
pnpm deploy        # 部署到 Cloudflare
```

更多说明：

- [页面修改指南](docs/change-guide.md)
- [项目结构](docs/project-structure.md)
- [内容仓库与部署](docs/content-and-deployment.md)
- [网站分享：使用和代码说明](docs/website-sharing.md)
