# 文件上传功能修复说明

## 问题描述

初始实现中，文件上传和删除功能无法正确识别用户的项目路径，导致文件被上传到了错误的位置。

## 根本原因

前端在调用上传/删除 API 时，直接使用了 `fetch` 而没有通过 SDK client，导致缺少了 `x-opencode-directory` 请求头。服务端依赖这个 header 来确定当前用户的项目目录。

### 错误的实现（之前的代码）
```typescript
upload: async (filePath: string, file: File | Blob) => {
  const formData = new FormData()
  formData.append("file", file)

  // ❌ 缺少 x-opencode-directory header
  const response = await fetch(`${sdk.url}/file/upload?path=${encodeURIComponent(filePath)}`, {
    method: "POST",
    body: formData,
  })
  // ...
}
```

### 正确的实现（修复后的代码）
```typescript
upload: async (filePath: string, file: File | Blob) => {
  const formData = new FormData()
  formData.append("file", file)

  // ✅ 添加 x-opencode-directory header
  const isNonASCII = /[^\x00-\x7F]/.test(sdk.directory)
  const encodedDirectory = isNonASCII ? encodeURIComponent(sdk.directory) : sdk.directory

  const response = await fetch(`${sdk.url}/file/upload?path=${encodeURIComponent(filePath)}`, {
    method: "POST",
    headers: {
      "x-opencode-directory": encodedDirectory,  // ✅ 关键修复
    },
    body: formData,
  })
  // ...
}
```

## 技术细节

### 1. SDK Client 如何处理 directory

SDK client 在创建时自动配置 `x-opencode-directory` header：

**packages/sdk/js/src/v2/client.ts:21-27**
```typescript
if (config?.directory) {
  const isNonASCII = /[^\x00-\x7F]/.test(config.directory)
  const encodedDirectory = isNonASCII ? encodeURIComponent(config.directory) : config.directory
  config.headers = {
    ...config.headers,
    "x-opencode-directory": encodedDirectory,  // ✅ 自动添加
  }
}
```

### 2. 服务端如何获取 directory

**packages/opencode/src/server/server.ts:187-203**
```typescript
.use(async (c, next) => {
  // 从 query 或 header 获取 directory
  const raw = c.req.query("directory") || c.req.header("x-opencode-directory") || process.cwd()
  const directory = (() => {
    try {
      return decodeURIComponent(raw)
    } catch {
      return raw
    }
  })()

  // 为当前请求设置项目目录
  return Instance.provide({
    directory,  // ✅ 设置 Instance.directory
    init: InstanceBootstrap,
    async fn() {
      return next()
    },
  })
})
```

### 3. File 模块如何使用 directory

**packages/opencode/src/file/index.ts:589**
```typescript
export async function upload(input: { path: string; content: Buffer; filename?: string }) {
  // ✅ 使用 Instance.directory 拼接完整路径
  const full = path.join(Instance.directory, filePath)

  // 安全检查
  if (!Instance.containsPath(full)) {
    throw new Error(`Access denied: path escapes project directory`)
  }

  // 写入文件
  await fs.promises.writeFile(full, content)
}
```

## 完整的数据流

### 修复后的完整流程

```
1. 前端选择文件
   ↓
2. 调用 file.upload("src/test.txt", file)
   ↓
3. 发送 HTTP 请求
   POST /file/upload?path=src/test.txt
   Headers:
     x-opencode-directory: /Users/john/my-project  ✅
   Body: multipart/form-data with file
   ↓
4. 服务端中间件 (server.ts:189)
   const raw = c.req.header("x-opencode-directory")  ✅
   // raw = "/Users/john/my-project"
   ↓
5. 设置 Instance.directory
   Instance.provide({ directory: "/Users/john/my-project" })  ✅
   ↓
6. File.upload() 处理 (file/index.ts:589)
   const full = path.join(Instance.directory, "src/test.txt")
   // full = "/Users/john/my-project/src/test.txt"  ✅
   ↓
7. 写入文件到正确位置 ✅
```

## 修复内容

### 修改的文件

**packages/app/src/context/file.tsx**

在三个方法中都添加了 `x-opencode-directory` header：

1. **upload()** - 第 730-737 行
2. **uploadBinary()** - 第 749-757 行
3. **deleteFile()** - 第 769-777 行

### 添加的代码逻辑

```typescript
// 处理非 ASCII 字符路径（与 SDK client 保持一致）
const isNonASCII = /[^\x00-\x7F]/.test(sdk.directory)
const encodedDirectory = isNonASCII ? encodeURIComponent(sdk.directory) : sdk.directory

// 添加 header
headers: {
  "x-opencode-directory": encodedDirectory,
}
```

## 测试验证

### 测试场景 1: 上传到根目录
```typescript
// 当前项目: /Users/john/my-project
await file.upload("test.txt", file)
// ✅ 文件保存到: /Users/john/my-project/test.txt
```

### 测试场景 2: 上传到子目录
```typescript
// 当前项目: /Users/john/my-project
await file.upload("src/uploads/test.txt", file)
// ✅ 文件保存到: /Users/john/my-project/src/uploads/test.txt
```

### 测试场景 3: 删除文件
```typescript
// 当前项目: /Users/john/my-project
await file.deleteFile("src/test.txt")
// ✅ 删除: /Users/john/my-project/src/test.txt
```

### 测试场景 4: 非ASCII路径
```typescript
// 当前项目: /Users/john/我的项目
await file.upload("测试.txt", file)
// ✅ 文件保存到: /Users/john/我的项目/测试.txt
```

## 兼容性说明

- ✅ 与 SDK client 的实现保持一致
- ✅ 支持非 ASCII 字符路径
- ✅ 支持所有操作系统（Windows, macOS, Linux）
- ✅ 正确处理路径分隔符

## 相关文档

- SDK Client 实现: `packages/sdk/js/src/v2/client.ts`
- 服务端中间件: `packages/opencode/src/server/server.ts`
- File 模块: `packages/opencode/src/file/index.ts`
- File Context: `packages/app/src/context/file.tsx`
