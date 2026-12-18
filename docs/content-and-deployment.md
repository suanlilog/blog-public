# 内容仓库与部署

网站代码和固定视觉配置位于 `suanlilog/blog-public`；文章、图片、相册、项目、分享等经常变化的个人内容位于 `suanlilog/blog-content`。

## 内容仓库结构

`blog-content` 根目录按网站路径存放内容：

```text
public/blogs/                 文章 Markdown、文章配置、文章图片和索引
public/images/pictures/       相册图片
public/images/project/        项目图片
public/images/share/          分享条目图片
public/images/blogger/        博主头像
src/app/about/list.json       关于页面
src/app/pictures/list.json    相册索引
src/app/projects/list.json    项目列表
src/app/bloggers/list.json    博主列表
src/app/share/list.json       分享列表
src/app/snippets/list.json    句子列表
```

每篇文章位于 `public/blogs/<slug>/`，包含 `index.md` 和 `config.json`。文章索引位于 `public/blogs/index.json`，分类位于 `public/blogs/categories.json`。

## 构建时同步

`pnpm build` 会先运行 `scripts/sync-content.mjs`，从 `blog-content` 下载允许的内容文件到本地 `public/`，然后执行 Next.js 构建。因此 `blog-public` 中的 `public/blogs` 内容是构建工作目录中的同步副本，内容源仍然是 `blog-content`。

同步目标可以通过下面的环境变量覆盖：

```text
CONTENT_GITHUB_OWNER
CONTENT_GITHUB_REPO
CONTENT_GITHUB_BRANCH
```

## Vercel 配置

将 `blog-public` 导入 Vercel 后，可以配置：

```text
NEXT_PUBLIC_SITE_URL=https://www.suanlilog.com
NEXT_PUBLIC_GITHUB_OWNER=suanlilog
NEXT_PUBLIC_GITHUB_REPO=blog-public
NEXT_PUBLIC_GITHUB_BRANCH=main
NEXT_PUBLIC_CONTENT_GITHUB_OWNER=suanlilog
NEXT_PUBLIC_CONTENT_GITHUB_REPO=blog-content
NEXT_PUBLIC_CONTENT_GITHUB_BRANCH=main
SITE_URL=https://www.suanlilog.com
```

## 启用独立管理后台

读者页面保留浏览、搜索、音乐和点赞。管理员直接访问 `/admin`，用 GitHub 登录。前台没有后台链接，旧地址 `/write` 和 `/write/<slug>` 会转入受保护的写作页。后台需要支持 Next.js 服务端运行时的部署环境。

### 1. 设置 GitHub 登录

1. 在 [GitHub 开发者设置](https://github.com/settings/developers) 中注册一个 OAuth App，用来核对登录身份。Homepage URL 填实际站点地址，例如 `https://www.suanlilog.com`。
2. 将 Authorization callback URL 设为 `https://www.suanlilog.com/api/auth/callback`。如果域名不同，请同步修改站点来源和回调地址。本地调试可单独注册一个应用，使用 `http://localhost:2025/api/auth/callback`。
3. 记录 Client ID 并创建 Client Secret。登录只查询当前用户的 GitHub 身份，不请求仓库写权限。
4. 打开 `https://api.github.com/users/你的个人用户名`，将返回的数字 `id` 填入 `ADMIN_GITHUB_ID`。这里需要实际登录的个人账号 ID，组织 ID、App ID 和用户名都无法用于此项。

### 2. 配置发布权限

继续使用已有 [GitHub App](https://github.com/settings/apps)，在 Install App 下确认 `blog-public` 和 `blog-content` 均已授权，仓库权限 Contents 为 Read and write。使用它的 App ID 和完整 PEM 私钥。需要重新生成时，进入该 App 的 Private keys 区域。新凭据验证后可撤销旧私钥，尤其是曾经在浏览器中缓存过的密钥。

### 3. 设置服务端环境变量

在部署平台的生产环境中填写下表。仅本地开发时可以保存在未提交的 `.env.local`。这些值都不加 `NEXT_PUBLIC_` 前缀。不要把生产凭据提供给不受信任的预览构建。

| 变量 | 取值 |
| --- | --- |
| `ADMIN_ORIGIN` | 站点来源，例如 `https://www.suanlilog.com`，本地用 `http://localhost:2025` |
| `ADMIN_GITHUB_ID` | 唯一允许管理的 GitHub 个人账号数字 ID |
| `ADMIN_SESSION_SECRET` | 随机签名密钥，可用 `openssl rand -hex 32` 生成，至少 32 个字符 |
| `GITHUB_CLIENT_ID` | 第 1 步的 OAuth Client ID |
| `GITHUB_CLIENT_SECRET` | 第 1 步的 OAuth Client Secret |
| `GITHUB_APP_ID` | 第 2 步的 GitHub App ID |
| `GITHUB_APP_PRIVATE_KEY` | 第 2 步 PEM 文件完整内容，含首尾标记。支持真实换行或字面量 `\n` |

配置后重新部署。缺少登录配置时，后台保持关闭，读者仍可访问博客。缺少发布凭据时，管理员可登录，但无法向仓库保存。请逐步替换旧配置，原有的 `NEXT_PUBLIC_GITHUB_ENCRYPT_KEY` 已不再使用。

### 4. 使用和验证

- 用未登录的浏览器打开 `/admin/posts` 和 `/write`，确认只能看到登录页。换用非管理员账号应显示无权限。
- 登录后，控制台显示当前构建的统计数据。文章列表支持搜索、编辑和批量删除。分类管理维护写作时的备选分类，移除选项会保留已有文章的分类。
- 首页装修中点击「进入主页拖拽」，排版后点「完成排版，返回设置」，再点「保存更改」。实时预览不会提交。
- 文章、附件、相册、项目、分享、句子和关于页面写入 `blog-content`。站点配置、头像、主题和布局写入 `blog-public`。内容在下一次构建部署完成后展示。等待部署完成再从其他标签页编辑同一列表，以免用旧数据覆盖刚保存的内容。
- Next.js Server Actions 的请求体上限设为 16 MB，实际可用大小还受部署平台限制。较大的图片建议先压缩或分批上传。
- 「隐藏文章」只控制列表展示。公开内容仓库和构建后的静态文件仍可通过地址直接读取。请勿将敏感信息作为隐藏文章发布。
- 会话保存在 HttpOnly Cookie 中，有效期 8 小时。退出登录会清除当前浏览器的 Cookie。若需要使所有旧会话失效，请轮换 `ADMIN_SESSION_SECRET` 并重新部署。
- 在项目根目录执行 `pnpm test` 可验证登录、权限、仓库路径和分享操作。测试使用模拟的 GitHub 响应，不会写入线上仓库。

如果希望 `blog-content` 推送后自动部署，可以在 Vercel 创建 Deploy Hook，再将 Hook 地址添加到 `blog-content` 的 GitHub Webhook，事件选择 `Just the push event`。

旧文章已经转换到本地忽略目录 `content-seed/`。创建内容仓库后，将其中的文件复制到 `blog-content` 根目录并推送；该目录不会提交到 `blog-public`。
