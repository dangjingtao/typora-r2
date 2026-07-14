# typora-r2

一个用于将本地图片上传到 Cloudflare R2 的命令行工具。工具会在上传前自动处理图片方向并转换为 WebP，上传成功后输出图片的公开访问地址，适合配合 Typora 或其他 Markdown 编辑器使用。

## 功能

- 从命令行接收一个本地图片路径。
- 使用 Sharp 自动读取 EXIF 方向并旋转图片，避免手机照片方向错误。
- 将图片转换为 WebP，压缩质量固定为 `82`。
- 将文件上传到 Cloudflare R2 的 `images/` 目录。
- 使用时间戳和清理后的原文件名生成对象名，降低重名覆盖风险。
- 上传成功后直接输出公开 URL，可复制到 Markdown 中使用。
- 支持中文文件名；文件名中的其他特殊字符会转换为连字符。

## 工作流程

```text
本地图片
  -> 检查路径
  -> 读取并纠正 EXIF 方向
  -> 转换为 WebP
  -> 上传到 R2/images/
  -> 输出公开访问 URL
```

## 环境要求

- Node.js 18 或更高版本，推荐使用当前 LTS 版本。
- 一个已创建的 Cloudflare R2 Bucket。
- 一个具有该 Bucket 写入权限的 R2 API Token。
- 一个已经配置好公共访问的域名，或 R2 自定义域名。

## 安装

在项目目录执行：

```bash
npm install
```

`sharp` 在安装时可能会下载平台对应的原生依赖。若安装过程失败，请先确认 Node.js 与当前系统架构匹配，再重新执行 `npm install`。

## Cloudflare R2 配置

### 1. 创建访问密钥

在 Cloudflare 控制台中进入 R2，创建 API Token，并记录以下信息：

- Account ID
- Access Key ID
- Secret Access Key
- Bucket 名称

访问密钥至少需要目标 Bucket 的对象写入权限。不要把 Secret Access Key 提交到 Git 仓库、截图或公开日志中。

### 2. 配置公开访问地址

目标 Bucket 需要配置一个可以访问对象的公开域名，例如：

```text
https://img.example.com
```

这个地址应当能够直接访问 `images/xxx.webp`。不要在末尾添加 `/`，否则输出地址会出现双斜杠。

### 3. 创建 `.env`

复制示例文件：

```bash
cp .env.example .env
```

然后编辑 `.env`：

```dotenv
R2_ACCOUNT_ID=你的 Cloudflare Account ID
R2_ACCESS_KEY_ID=你的 R2 Access Key ID
R2_SECRET_ACCESS_KEY=你的 R2 Secret Access Key
R2_BUCKET=你的 R2 Bucket 名称
R2_PUBLIC_BASE_URL=https://img.example.com
```

变量说明：

| 变量 | 说明 |
| --- | --- |
| `R2_ACCOUNT_ID` | Cloudflare Account ID，用于构造 R2 S3 兼容端点 |
| `R2_ACCESS_KEY_ID` | R2 API Token 的 Access Key ID |
| `R2_SECRET_ACCESS_KEY` | R2 API Token 的 Secret Access Key |
| `R2_BUCKET` | 要上传到的 Bucket 名称 |
| `R2_PUBLIC_BASE_URL` | Bucket 对象的公开访问域名，不带末尾 `/` |

`.env` 已被 `.gitignore` 忽略。请保留这一设置，并确认提交前没有把真实密钥写入其他文件。

## 使用方式

### 直接使用 Node.js

在项目目录执行：

```bash
node upload.mjs "C:\\Users\\me\\Pictures\\example.png"
```

路径包含空格时必须使用引号。相对路径也可以使用：

```bash
node upload.mjs "./assets/example.jpg"
```

上传成功后，终端会输出类似下面的 URL：

```text
https://img.example.com/images/1710000000000-example.webp
```

可以直接将输出内容粘贴到 Markdown：

```markdown
![图片说明](https://img.example.com/images/1710000000000-example.webp)
```

### 使用 Windows 批处理文件

项目包含 `upload.cmd.example`，内容默认使用以下 Node.js 路径：

```text
C:\Program Files\nodejs\node.exe
```

如果该路径适用于当前电脑，可以将它复制为 `upload.cmd`，然后在命令行中执行：

```bat
upload.cmd "C:\Users\me\Pictures\example.png"
```

也可以将 `upload.cmd` 的完整路径加入 Windows 的 `PATH`，之后在任意目录执行：

```bat
upload "C:\Users\me\Pictures\example.png"
```

如果 Node.js 安装在其他位置，请修改 `upload.cmd` 中的 Node.js 可执行文件路径和项目目录路径。批处理文件会把参数原样传给 `upload.mjs`。

## 图片处理规则

- 输出格式始终为 WebP，原始扩展名不会保留。
- 输出质量固定为 `82`，当前脚本没有提供命令行参数修改该值。
- 图片会执行 `.rotate()`，按 EXIF 信息纠正方向。
- 对象名格式为：`images/时间戳-清理后的原文件名.webp`。
- 原文件名中的英文字母、数字、下划线、中文和连字符会保留；其他字符会替换为 `-`，连续的 `-` 会合并。
- 如果清理后文件名为空，则使用 `image` 作为文件名。
- 上传对象的 `Content-Type` 为 `image/webp`。
- 缓存策略为 `public, max-age=31536000, immutable`，因为对象名包含时间戳，适合长期缓存。
- 原始图片不会被修改，也不会写回本地目录。

## 错误提示与排查

### `用法：node upload.mjs "图片路径"`

没有传入图片路径。请在命令后添加一个文件路径。

### `找不到图片：...`

传入的路径不存在。请检查盘符、文件名、扩展名和引号；也可以先使用绝对路径验证。

### `请检查 .env，R2 配置不完整`

`.env` 缺少以下任意变量：`R2_ACCOUNT_ID`、`R2_ACCESS_KEY_ID`、`R2_SECRET_ACCESS_KEY`、`R2_BUCKET` 或 `R2_PUBLIC_BASE_URL`。请对照配置示例检查变量名和值。

### 上传失败或返回权限错误

重点检查：

1. Access Key 与 Secret Access Key 是否属于 R2 API Token。
2. Token 是否对 `R2_BUCKET` 对应的 Bucket 具有写入权限。
3. `R2_ACCOUNT_ID` 和 Bucket 名称是否正确。
4. 当前网络是否可以访问 `https://<Account ID>.r2.cloudflarestorage.com`。

### URL 无法打开

检查 `R2_PUBLIC_BASE_URL` 是否对应实际的公共访问域名，并确认 Bucket 或自定义域名已经启用公共访问。脚本只负责上传，不会自动为 Bucket 配置公共访问权限。

## 项目文件

```text
.
├─ upload.mjs           # 上传和图片转换逻辑
├─ upload.cmd.example   # Windows 批处理文件示例
├─ .env.example         # 环境变量示例
├─ package.json         # 项目依赖
└─ README.md            # 使用说明
```

## 安全建议

- 不要提交 `.env`，不要在命令行参数中传递密钥。
- 使用权限范围尽可能小的 R2 API Token，只授予需要写入的 Bucket。
- 不要把上传错误日志和 `.env` 内容一起发送给他人。
- 如果密钥泄露，请立即在 Cloudflare 控制台撤销并重新创建。

## 许可证

本项目基于 MIT 许可证开源，详见 [LICENSE](LICENSE) 文件。
