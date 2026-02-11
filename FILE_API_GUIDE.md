# 文件上传和删除 API 使用指南

## 概述

新增了两个文件管理 API：
- **上传文件**: POST `/file/upload`
- **删除文件**: DELETE `/file/delete`

## API 详情

### 1. 上传文件

**端点**: `POST /file/upload`

**参数**:
- `path` (query): 文件上传的目标路径，相对于项目根目录
- 文件内容 (body): 支持 `multipart/form-data` 或 `application/octet-stream`

**请求示例**:

##### 方式 1: 使用 multipart/form-data (推荐)
```bash
curl -X POST "http://localhost:4096/file/upload?path=src/example.txt" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@/local/path/to/file.txt"
```

##### 方式 2: 使用 application/octet-stream
```bash
curl -X POST "http://localhost:4096/file/upload?path=src/example.txt" \
  -H "Content-Type: application/octet-stream" \
  --data-binary "@/local/path/to/file.txt"
```

**成功响应** (200):
```json
{
  "path": "src/example.txt",
  "name": "example.txt",
  "size": 1024,
  "success": true
}
```

**错误响应** (400):
```json
{
  "error": "Invalid content type"
}
```

**功能说明**:
- 如果父目录不存在，会自动创建
- 会检查路径是否在项目目录内（防止路径遍历攻击）
- 自动记录上传日志

---

### 2. 删除文件

**端点**: `DELETE /file/delete`

**参数**:
- `path` (query): 要删除的文件路径，相对于项目根目录

**请求示例**:
```bash
curl -X DELETE "http://localhost:4096/file/delete?path=src/example.txt"
```

**成功响应** (200):
```json
{
  "path": "src/example.txt",
  "success": true
}
```

**错误响应**:
- 文件不存在: `404` 或错误消息
- 路径不在项目内: `400` 或错误消息

**功能说明**:
- 只能删除项目目录内的文件
- 删除前会检查文件是否存在
- 自动记录删除日志

---

## JavaScript/TypeScript 客户端示例

### 上传文件

```typescript
async function uploadFile(filePath: string, file: File) {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`/file/upload?path=${encodeURIComponent(filePath)}`, {
    method: 'POST',
    body: formData,
  })

  const result = await response.json()
  return result
}

// 使用示例
const fileInput = document.querySelector('input[type="file"]')
const file = fileInput.files[0]

await uploadFile('src/uploads/example.txt', file)
```

### 删除文件

```typescript
async function deleteFile(filePath: string) {
  const response = await fetch(`/file/delete?path=${encodeURIComponent(filePath)}`, {
    method: 'DELETE',
  })

  const result = await response.json()
  return result
}

// 使用示例
await deleteFile('src/uploads/example.txt')
```

---

## 安全特性

1. **路径验证**: 所有路径都会检查是否在项目目录内，防止路径遍历攻击
2. **自动创建目录**: 上传时会自动创建不存在的父目录
3. **日志记录**: 所有操作都会记录到日志中

---

## 注意事项

1. 上传大文件时建议使用 `application/octet-stream` 方式
2. 删除操作不可逆，请谨慎使用
3. 文件路径是相对于项目根目录的
4. 需要确保服务端有对应的目录写入权限
