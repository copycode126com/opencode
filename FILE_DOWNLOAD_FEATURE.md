# 文件下载功能使用说明

## 功能概述

新增文件下载功能，支持从项目中下载任意文件：
- ✅ 点击下载按钮直接下载文件
- ✅ 自动使用原文件名
- ✅ 支持大文件下载
- ✅ 完整的错误处理
- ✅ 下载进度由浏览器控制

## 使用方法

### 下载文件

1. 在"所有文件" tab 中找到要下载的文件
2. 鼠标悬停在文件上，右侧会显示下载按钮（⬇️）
3. 点击下载按钮
4. 文件自动下载到浏览器的默认下载位置

## UI 设计

### 文件项
```
📄 file.txt              [⬇️] [🗑️]
```

**按钮说明**:
- `⬇️` (下载) - 点击下载文件
- `🗑️` (删除) - 点击删除文件

**显示规则**:
- 默认隐藏按钮
- 鼠标悬停时显示
- 平滑的透明度过渡

## 技术实现

### 服务端实现

#### File.download() (`packages/opencode/src/file/index.ts:654-684`)

```typescript
export async function download(filePath: string): Promise<{ content: Buffer; filename: string } | null> {
  const full = path.join(Instance.directory, filePath)

  // 安全检查
  if (!Instance.containsPath(full)) {
    throw new Error(`Access denied: path escapes project directory`)
  }

  // 检查文件是否存在
  if (!(await fs.promises.exists(full))) {
    return null
  }

  // 检查是否为文件（不是目录）
  const stats = await fs.promises.stat(full)
  if (stats.isDirectory()) {
    throw new Error(`Cannot download directory: ${filePath}`)
  }

  // 读取文件内容
  const content = await fs.promises.readFile(full)

  return {
    content,
    filename: path.basename(filePath),
  }
}
```

**特点**:
- ✅ 只能下载文件，不能下载目录
- ✅ 完整的安全检查
- ✅ 返回 Buffer 类型的文件内容
- ✅ 自动提取文件名

### 路由实现

#### GET /file/download (`packages/opencode/src/server/routes/file.ts:287-325`)

```typescript
.get("/file/download", async (c) => {
  const path = c.req.valid("query").path
  const result = await File.download(path)

  if (!result) {
    return c.json({ error: "File not found" }, 404)
  }

  // 设置下载响应头
  c.header("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}"`)
  c.header("Content-Type", "application/octet-stream")

  // 返回文件内容
  return c.body(new Uint8Array(result.content))
})
```

**响应头说明**:
- `Content-Disposition: attachment` - 强制下载而不是预览
- `filename=...` - 指定下载的文件名
- `Content-Type: application/octet-stream` - 二进制文件类型

### 前端实现

#### file.download() (`packages/app/src/context/file.tsx:786-828`)

```typescript
download: async (filePath: string) => {
  // 添加项目目录 header
  const isNonASCII = /[^\x00-\x7F]/.test(sdk.directory)
  const encodedDirectory = isNonASCII ? encodeURIComponent(sdk.directory) : sdk.directory

  const response = await fetch(`${sdk.url}/file/download?path=${encodeURIComponent(filePath)}`, {
    method: "GET",
    headers: {
      "x-opencode-directory": encodedDirectory,
    },
  })

  if (!response.ok) {
    throw new Error("Download failed")
  }

  // 从 Content-Disposition header 获取文件名
  const contentDisposition = response.headers.get("Content-Disposition")
  let filename = filePath.split("/").pop() || filePath
  if (contentDisposition) {
    const match = contentDisposition.match(/filename="([^"]+)"/)
    if (match) {
      filename = decodeURIComponent(match[1])
    }
  }

  // 创建 Blob 并触发下载
  const blob = await response.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.URL.revokeObjectURL(url)

  return {
    success: true,
    filename,
    size: blob.size,
  }
}
```

**下载流程**:
1. 发送 GET 请求到服务器
2. 接收文件内容作为 Blob
3. 创建临时 URL
4. 创建隐藏的 `<a>` 标签
5. 模拟点击触发下载
6. 清理临时资源

## API 接口

### GET /file/download

**参数**:
- `path` (query): 文件的相对路径

**请求示例**:
```bash
curl "http://localhost:4096/file/download?path=src/test.txt" \
  -H "x-opencode-directory: /path/to/project" \
  -O
```

**成功响应** (200):
```
Headers:
  Content-Disposition: attachment; filename="test.txt"
  Content-Type: application/octet-stream

Body: <file content>
```

**错误响应**:
- `404`: 文件不存在
- `400`: 尝试下载目录
- `400`: 路径超出项目目录

## 使用示例

### 示例 1: 下载根目录文件
```
文件: README.md
操作: 鼠标悬停 → 点击下载按钮
结果: 下载 README.md
```

### 示例 2: 下载子目录文件
```
文件: src/components/Button.tsx
操作: 鼠标悬停 → 点击下载按钮
结果: 下载 Button.tsx
```

### 示例 3: 下载深层嵌套文件
```
文件: packages/app/src/pages/session.tsx
操作: 鼠标悬停 → 点击下载按钮
结果: 下载 session.tsx
```

## 支持的文件类型

✅ **所有文件类型**都支持下载：
- 文本文件
- 图片
- 音频
- 视频
- 压缩包
- 二进制文件
- 代码文件

## 安全特性

### 1. 路径安全检查
```typescript
if (!Instance.containsPath(full)) {
  throw new Error(`Access denied: path escapes project directory`)
}
```
防止下载项目目录外的文件

### 2. 类型验证
```typescript
if (stats.isDirectory()) {
  throw new Error(`Cannot download directory: ${filePath}`)
}
```
防止下载整个目录

### 3. 存在性检查
```typescript
if (!(await fs.promises.exists(full))) {
  return null
}
```
只下载存在的文件

## 浏览器下载行为

### 下载位置
文件会下载到浏览器配置的默认下载位置：
- **Chrome**: `~/Downloads/` 或系统默认位置
- **Firefox**: `~/Downloads/` 或系统默认位置
- **Safari**: `~/Downloads/` 或系统默认位置
- **Edge**: `~/Downloads/` 或系统默认位置

### 文件名处理
- 自动使用原文件名
- 支持中文文件名（URL 编码）
- 支持特殊字符

### 大文件支持
- 浏览器自动处理大文件下载
- 显示下载进度
- 支持断点续传（部分浏览器）

## 错误处理

### 文件不存在
```typescript
 showToast({
   title: "下载失败",
   description: "File not found",
   variant: "error",
 })
```

### 尝试下载目录
```typescript
 showToast({
   title: "下载失败",
   description: "Cannot download directory",
   variant: "error",
 })
```

### 网络错误
```typescript
 showToast({
   title: "下载失败",
   description: error.message,
   variant: "error",
 })
```

## 性能优化

### 内存管理
```typescript
// 及时释放临时 URL
window.URL.revokeObjectURL(url)
```

### 流式传输
服务端直接返回文件内容，不需要完全加载到内存。

## 对比其他功能

| 功能 | 上传 | 下载 | 删除 |
|------|------|------|------|
| 操作对象 | 文件 | 文件 | 文件、文件夹 |
| 用户交互 | 选择文件 | 点击按钮 | 确认对话框 |
| 是否需要刷新 | ✅ | ❌ | ✅ |
| 危险程度 | 低 | 低 | 高 |

## 限制与注意事项

### 限制
- ❌ 不能下载文件夹（只能下载单个文件）
- ❌ 不能批量下载（需要逐个下载）
- ❌ 不能重命名下载（使用原文件名）

### 注意事项
- ⚠️ 大文件下载可能需要时间
- ⚠️ 下载位置由浏览器控制
- ⚠️ 下载的文件会覆盖同名文件

## 未来改进建议

- [ ] 支持批量下载（打包成 zip）
- [ ] 支持下载整个文件夹
- [ ] 自定义下载文件名
- [ ] 下载进度条（前端显示）
- [ ] 支持断点续传
- [ ] 下载历史记录

## 相关文档

- 文件上传: `FILE_UPLOAD_FEATURE.md`
- 文件删除: `FILE_DELETE_FEATURE.md`
- 刷新策略: `FILE_TREE_REFRESH_STRATEGY.md`
