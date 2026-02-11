# 文件上传功能使用说明

## 功能概述

在文件树（"所有文件" tab）中新增了文件上传功能：

1. **顶部新增按钮** - 在文件列表顶部的"刷新"按钮旁边添加了"新增"按钮，点击可上传文件到项目根目录
2. **文件夹上传按钮** - 每个文件夹后面都有一个"+"按钮，点击可上传文件到该文件夹

## 使用方法

### 方式 1: 上传到根目录

1. 切换到"所有文件" tab
2. 点击顶部工具栏的"新增"按钮
3. 选择要上传的文件
4. 文件会自动上传到项目根目录
5. 上传成功后会显示提示信息，文件列表会自动刷新

### 方式 2: 上传到指定文件夹

1. 切换到"所有文件" tab
2. 找到目标文件夹（如果未展开，先点击文件夹展开）
3. 鼠标悬停在文件夹上，右侧会显示一个"+"按钮
4. 点击"+"按钮
5. 选择要上传的文件
6. 文件会自动上传到该文件夹
7. 上传成功后会显示提示信息，文件列表会自动刷新

## 功能特性

✅ **自动刷新**: 上传成功后自动刷新文件列表
✅ **错误处理**: 上传失败时会显示错误提示
✅ **路径处理**: 自动处理文件路径，支持嵌套目录
✅ **用户反馈**: 上传成功/失败都有 Toast 提示
✅ **UI 优化**: 上传按钮默认隐藏，鼠标悬停时显示

## UI 设计

### 顶部工具栏
```
┌─────────────────────────────────┐
│     [刷新]  [新增]              │
├─────────────────────────────────┤
│ 📁 src/                    [+] │
│ 📁 packages/               [+] │
│ 📄 README.txt                   │
└─────────────────────────────────┘
```

### 文件夹项
```
📁 folder_name/              [+]
  ├─ 📁 subfolder/           [+]
  └─ 📄 file.txt
```

## 技术实现

### 前端组件

**session.tsx** - 顶部"新增"按钮
```typescript
<Button onClick={() => {
  const input = document.createElement("input")
  input.type = "file"
  input.onchange = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    await file.upload(file.name, file)
    await file.tree.refresh("")
  }
  input.click()
}}>
  新增
</Button>
```

**file-tree.tsx** - 文件夹上传按钮
```typescript
<Show when={props.onUploadToDirectory}>
  <button
    data-upload-button
    onClick={(e) => {
      e.stopPropagation()
      props.onUploadToDirectory?.(node.path)
    }}
  >
    <Icon name="plus" size="small" />
  </button>
</Show>
```

### API 调用

前端调用 `file.upload(filePath, file)` 方法：
- 使用 `multipart/form-data` 格式上传
- 自动处理文件路径编码
- 包含完整的错误处理

### 服务端处理

服务端 `POST /file/upload` 接收文件：
- 验证路径安全（防止路径遍历攻击）
- 自动创建不存在的目录
- 返回上传结果（路径、文件名、大小、成功状态）

## 样式说明

上传按钮的样式特点：
- 默认隐藏（`opacity-0`）
- 鼠标悬停在文件夹项上时显示（`group-hover:opacity-100`）
- 平滑过渡效果（`transition-opacity`）
- 小图标设计（`size-4`）
- 悬停时颜色变化（`hover:text-icon-base`）

## 注意事项

1. **文件覆盖**: 如果上传同名文件，会覆盖原文件
2. **大文件**: 上传大文件可能需要一些时间，请耐心等待
3. **目录创建**: 上传到不存在的目录时，会自动创建该目录
4. **路径分隔符**: 服务端会自动处理不同操作系统的路径分隔符

## 未来改进建议

- [ ] 添加上传进度条
- [ ] 支持多文件上传
- [ ] 支持拖拽上传
- [ ] 添加文件大小限制提示
- [ ] 支持上传前重命名文件
- [ ] 添加上传取消功能
