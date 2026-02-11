# 前端文件上传和删除使用指南

## 概述

在前端 `useFile()` context 中新增了三个文件管理方法：
- **upload()**: 上传文件（使用 File 或 Blob）
- **uploadBinary()**: 上传二进制数据（使用 ArrayBuffer）
- **deleteFile()**: 删除文件

## API 方法

### 1. upload()

上传文件到指定路径，支持 `File` 或 `Blob` 对象。

**签名**:
```typescript
upload(filePath: string, file: File | Blob): Promise<{
  path: string
  name: string
  size: number
  success: boolean
}>
```

**参数**:
- `filePath`: 目标文件路径（相对于项目根目录）
- `file`: File 或 Blob 对象

**返回**: Promise，包含上传结果信息

**示例**:
```typescript
import { useFile } from "@/context/file"

function MyComponent() {
  const file = useFile()

  const handleFileUpload = async (fileList: FileList) => {
    try {
      const file = fileList[0]
      const result = await file.upload("src/uploads/example.txt", file)
      console.log("上传成功:", result)
      // { path: "src/uploads/example.txt", name: "example.txt", size: 1024, success: true }
    } catch (error) {
      console.error("上传失败:", error)
    }
  }

  return (
    <input
      type="file"
      onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
    />
  )
}
```

---

### 2. uploadBinary()

上传二进制数据到指定路径，使用 `ArrayBuffer`。

**签名**:
```typescript
uploadBinary(filePath: string, content: ArrayBuffer): Promise<{
  path: string
  name: string
  size: number
  success: boolean
}>
```

**参数**:
- `filePath`: 目标文件路径（相对于项目根目录）
- `content`: ArrayBuffer 对象

**返回**: Promise，包含上传结果信息

**示例**:
```typescript
import { useFile } from "@/context/file"

function MyComponent() {
  const file = useFile()

  const handleBinaryUpload = async () => {
    try {
      // 从某个来源获取 ArrayBuffer
      const buffer = new ArrayBuffer(1024)
      const view = new Uint8Array(buffer)
      // 填充数据...
      view.set([72, 101, 108, 108, 111]) // "Hello"

      const result = await file.uploadBinary("src/data/binary.dat", buffer)
      console.log("二进制上传成功:", result)
    } catch (error) {
      console.error("上传失败:", error)
    }
  }

  return <button onClick={handleBinaryUpload}>上传二进制数据</button>
}
```

**使用场景**:
- 上传 Canvas 生成的图片数据
- 上传从其他 API 获取的二进制数据
- 上传处理过的音频/视频数据

---

### 3. deleteFile()

删除指定路径的文件。

**签名**:
```typescript
deleteFile(filePath: string): Promise<{
  path: string
  success: boolean
}>
```

**参数**:
- `filePath`: 要删除的文件路径（相对于项目根目录）

**返回**: Promise，包含删除结果信息

**示例**:
```typescript
import { useFile } from "@/context/file"

function FileItem({ filePath }: { filePath: string }) {
  const file = useFile()

  const handleDelete = async () => {
    if (!confirm(`确定要删除 ${filePath} 吗？`)) return

    try {
      const result = await file.deleteFile(filePath)
      console.log("删除成功:", result)
      // { path: "src/uploads/example.txt", success: true }

      // 刷新文件列表
      await file.tree.refresh("")
    } catch (error) {
      console.error("删除失败:", error)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <span>{filePath}</span>
      <button onClick={handleDelete}>删除</button>
    </div>
  )
}
```

---

## 完整示例：文件管理组件

```typescript
import { useFile } from "@/context/file"
import { createSignal, For } from "solid-js"

function FileManager() {
  const file = useFile()
  const [uploading, setUploading] = createSignal(false)
  const [files, setFiles] = createSignal<string[]>([])

  const handleFileUpload = async (fileList: FileList) => {
    const selectedFile = fileList[0]
    if (!selectedFile) return

    setUploading(true)
    try {
      const result = await file.upload(`uploads/${selectedFile.name}`, selectedFile)
      console.log("上传成功:", result)

      // 刷新文件列表
      await file.tree.refresh("uploads")
      // 更新本地列表
      setFiles([...files(), result.path])
    } catch (error) {
      alert(`上传失败: ${error.message}`)
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteFile = async (filePath: string) => {
    if (!confirm(`确定要删除 ${filePath} 吗？`)) return

    try {
      await file.deleteFile(filePath)
      console.log("删除成功")

      // 刷新文件列表
      await file.tree.refresh("uploads")
      // 更新本地列表
      setFiles(files().filter(f => f !== filePath))
    } catch (error) {
      alert(`删除失败: ${error.message}`)
    }
  }

  return (
    <div class="p-4">
      {/* 上传区域 */}
      <div class="mb-4">
        <input
          type="file"
          disabled={uploading()}
          onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
          class="border rounded p-2"
        />
        {uploading() && <span class="ml-2">上传中...</span>}
      </div>

      {/* 文件列表 */}
      <div>
        <h3 class="text-lg font-bold mb-2">已上传文件</h3>
        <For each={files()}>
          {(filePath) => (
            <div class="flex items-center justify-between p-2 border-b">
              <span>{filePath}</span>
              <button
                onClick={() => handleDeleteFile(filePath)}
                class="text-red-500 hover:text-red-700"
              >
                删除
              </button>
            </div>
          )}
        </For>
      </div>
    </div>
  )
}

export default FileManager
```

---

## 错误处理

所有方法都会在失败时抛出错误，建议使用 try-catch 捕获：

```typescript
try {
  await file.upload("path/to/file.txt", fileObject)
  // 成功处理
} catch (error) {
  // 错误处理
  console.error("操作失败:", error.message)
  showToast({
    title: "操作失败",
    description: error.message,
    variant: "error"
  })
}
```

---

## TypeScript 类型

```typescript
interface FileContext {
  // ... 其他方法

  upload: (
    filePath: string,
    file: File | Blob
  ) => Promise<{
    path: string
    name: string
    size: number
    success: boolean
  }>

  uploadBinary: (
    filePath: string,
    content: ArrayBuffer
  ) => Promise<{
    path: string
    name: string
    size: number
    success: boolean
  }>

  deleteFile: (
    filePath: string
  ) => Promise<{
    path: string
    success: boolean
  }>
}
```

---

## 注意事项

1. **路径安全**: 所有路径都是相对于项目根目录的，不要使用绝对路径
2. **目录创建**: 上传时会自动创建不存在的父目录
3. **大文件**: 上传大文件时建议显示进度指示器
4. **删除确认**: 删除操作不可逆，建议添加确认对话框
5. **错误处理**: 始终使用 try-catch 处理可能的错误
6. **刷新列表**: 上传或删除后建议刷新文件树 `file.tree.refresh(path)`

---

## 与文件树集成

上传文件后，你可能想要刷新文件树以显示新文件：

```typescript
// 上传文件后刷新特定目录
await file.upload("src/new-file.txt", fileObject)
await file.tree.refresh("src")

// 或者刷新根目录
await file.tree.refresh("")
```

删除文件后同样可以刷新：

```typescript
await file.deleteFile("src/old-file.txt")
await file.tree.refresh("src")
```
