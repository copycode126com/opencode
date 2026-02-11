# 文件和文件夹删除功能使用说明

## 功能概述

现在支持删除文件和文件夹：
- ✅ 删除单个文件
- ✅ 删除文件夹（递归删除其中的所有内容）
- ✅ 删除确认对话框
- ✅ 安全检查（防止路径遍历攻击）
- ✅ 删除后自动刷新文件列表

## 使用方法

### 删除文件

1. 在"所有文件" tab 中找到要删除的文件
2. 鼠标悬停在文件上，右侧会显示删除图标（🗑️）
3. 点击删除图标
4. 确认删除操作
5. 文件被删除，列表自动刷新

### 删除文件夹

1. 在"所有文件" tab 中找到要删除的文件夹
2. 鼠标悬停在文件夹上，右侧会显示删除图标（🗑️）
3. 点击删除图标
4. **注意**：确认对话框会特别提示"删除文件夹将删除其中的所有内容"
5. 文件夹及其所有内容被删除，列表自动刷新

## UI 设计

### 文件项
```
📄 file.txt              [🗑️]
```
- 鼠标悬停时显示删除按钮
- 点击后弹出确认对话框

### 文件夹项
```
📁 folder/              [+] [🗑️]
  ├─ 📁 subfolder/       [+] [🗑️]
  └─ 📄 file.txt         [🗑️]
```
- 显示上传按钮（+）和删除按钮（🗑️）
- 删除文件夹会递归删除所有子内容

## 安全特性

### 1. 确认对话框
```typescript
// 文件删除
确定要删除文件 "test.txt" 吗？

// 文件夹删除
确定要删除文件夹 "src" 吗？

注意：删除文件夹将删除其中的所有内容！
```

### 2. 路径安全检查
```typescript
// 服务端检查
if (!Instance.containsPath(full)) {
  throw new Error(`Access denied: path escapes project directory`)
}
```

### 3. 存在性检查
```typescript
// 检查路径是否存在
if (!(await fs.promises.exists(full))) {
  throw new Error(`Path not found: ${filePath}`)
}
```

## API 接口

### DELETE /file/delete

**参数**:
- `path` (query): 文件或文件夹的相对路径

**请求示例**:
```bash
# 删除文件
curl -X DELETE "http://localhost:4096/file/delete?path=test.txt" \
  -H "x-opencode-directory: /path/to/project"

# 删除文件夹
curl -X DELETE "http://localhost:4096/file/delete?path=src" \
  -H "x-opencode-directory: /path/to/project"
```

**成功响应** (200):
```json
{
  "path": "test.txt",
  "type": "file",
  "success": true
}
```

或

```json
{
  "path": "src",
  "type": "directory",
  "success": true
}
```

**错误响应**:
- `404`: 路径不存在
- `400`: 路径超出项目目录
- `500`: 服务器错误

## 技术实现

### 服务端实现

#### File.deleteFile()
```typescript
export async function deleteFile(input: { path: string }) {
  const full = path.join(Instance.directory, filePath)

  // 安全检查
  if (!Instance.containsPath(full)) {
    throw new Error(`Access denied: path escapes project directory`)
  }

  // 检查是否存在
  if (!(await fs.promises.exists(full))) {
    throw new Error(`Path not found: ${filePath}`)
  }

  // 判断类型
  const stats = await fs.promises.stat(full)
  const isDirectory = stats.isDirectory()

  if (isDirectory) {
    // 递归删除目录
    await fs.promises.rm(full, { recursive: true, force: true })
    log.info("delete-directory", { path: filePath })
  } else {
    // 删除文件
    await fs.promises.unlink(full)
    log.info("delete-file", { path: filePath })
  }

  return {
    path: filePath,
    type: isDirectory ? "directory" : "file",
    success: true,
  }
}
```

### 前端实现

#### FileTree 组件
```typescript
<Show when={props.onDelete}>
  <button
    data-action-button
    class="shrink-0 size-4 flex items-center justify-center"
    onClick={(e) => {
      e.stopPropagation()
      props.onDelete?.(node.path, "file") // 或 "directory"
    }}
    title="删除"
  >
    <Icon name="trash" size="small" />
  </button>
</Show>
```

#### Session 页面
```typescript
onDelete={async (nodePath, nodeType) => {
  const itemType = nodeType === "directory" ? "文件夹" : "文件"

  // 显示确认对话框
  if (!confirm(`确定要删除${itemType} "${nodePath}" 吗？\n\n${
    nodeType === "directory" ? "注意：删除文件夹将删除其中的所有内容！" : ""
  }`)) {
    return
  }

  try {
    await file.deleteFile(nodePath)
    await file.tree.refresh("")

    showToast({
      title: "删除成功",
      description: `${itemType} ${nodePath} 已删除`,
      variant: "success",
    })
  } catch (error) {
    showToast({
      title: "删除失败",
      description: error.message,
      variant: "error",
    })
  }
}}
```

## 使用场景

### 场景 1: 删除单个文件
```
用户操作: 点击文件旁边的删除按钮
确认: "确定要删除文件 "test.txt" 吗？"
结果: 文件被删除
```

### 场景 2: 删除空文件夹
```
用户操作: 点击空文件夹旁边的删除按钮
确认: "确定要删除文件夹 "empty" 吗？\n\n注意：删除文件夹将删除其中的所有内容！"
结果: 空文件夹被删除
```

### 场景 3: 删除非空文件夹
```
用户操作: 点击包含文件的文件夹旁边的删除按钮
确认: "确定要删除文件夹 "src" 吗？\n\n注意：删除文件夹将删除其中的所有内容！"
结果: 文件夹及其所有文件和子文件夹被删除
```

## 注意事项

### ⚠️ 重要警告

1. **不可逆操作**: 删除操作无法撤销，请谨慎操作
2. **递归删除**: 删除文件夹会删除其中**所有内容**，包括：
   - 所有子文件
   - 所有子文件夹
   - 嵌套的子文件夹中的所有内容
3. **无回收站**: 删除的文件不会进入回收站，直接永久删除
4. **建议**: 删除重要文件/文件夹前，建议先备份

### 安全建议

- ✅ 删除前会显示确认对话框
- ✅ 删除文件夹时有特别警告提示
- ✅ 所有操作都有路径安全检查
- ✅ 无法删除项目目录外的文件

## 常见问题

### Q: 删除文件夹后可以恢复吗？
A: 不可以。删除操作是永久性的，请确保在删除前已备份重要数据。

### Q: 可以批量删除吗？
A: 目前不支持批量删除，需要逐个删除文件/文件夹。

### Q: 删除正在使用的文件会怎样？
A: 如果文件正在被其他程序使用，删除操作可能会失败，并显示错误信息。

### Q: 如何取消删除？
A: 在确认对话框中点击"取消"按钮即可。

## 未来改进建议

- [ ] 支持批量删除
- [ ] 添加撤销功能（软删除）
- [ ] 支持拖拽到回收站
- [ ] 添加删除历史记录
- [ ] 支持恢复已删除的文件
