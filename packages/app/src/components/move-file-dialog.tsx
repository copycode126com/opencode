import { createSignal, For, Show, onMount } from "solid-js"
import { Dialog } from "@opencode-ai/ui/dialog"
import { Button } from "@opencode-ai/ui/button"
import { Icon } from "@opencode-ai/ui/icon"
import { FileIcon } from "@opencode-ai/ui/file-icon"
import { useFile } from "@/context/file"
import type { FileNode } from "@opencode-ai/sdk/v2"

interface MoveFileDialogProps {
  sourcePath: string
  sourceType: "file" | "directory"
  onClose: () => void
  onConfirm: (destination: string) => void
}

export function MoveFileDialog(props: MoveFileDialogProps) {
  const file = useFile()
  const [selectedPath, setSelectedPath] = createSignal<string>("")
  const [expandedDirs, setExpandedDirs] = createSignal<Set<string>>(new Set([""]))
  const [dirs, setDirs] = createSignal<FileNode[]>([])
  const [loading, setLoading] = createSignal(true)

  // 加载目录列表
  onMount(async () => {
    try {
      setLoading(true)
      // 获取根目录的文件列表
      const nodes = file.tree.children("")
      // 只保留目录
      const directories = nodes.filter((node) => node.type === "directory")
      setDirs(directories)
    } catch (error) {
      console.error("加载目录列表失败:", error)
    } finally {
      setLoading(false)
    }
  })

  // 递归获取子目录
  const loadChildren = async (dirPath: string) => {
    try {
      const nodes = file.tree.children(dirPath)
      return nodes.filter((node) => node.type === "directory")
    } catch (error) {
      console.error("加载子目录失败:", error)
      return []
    }
  }

  // 切换目录展开状态
  const toggleExpand = async (dirPath: string) => {
    const expanded = new Set(expandedDirs())
    if (expanded.has(dirPath)) {
      expanded.delete(dirPath)
    } else {
      expanded.add(dirPath)
    }
    setExpandedDirs(expanded)
  }

  // 选择目录
  const selectDir = (dirPath: string) => {
    setSelectedPath(dirPath)
  }

  // 确认移动
  const handleConfirm = () => {
    if (selectedPath() === undefined) {
      return
    }

    // 如果选中的是根目录（空字符串），直接使用文件名
    // 否则使用 目录/文件名 的格式
    const fileName = props.sourcePath.split("/").pop() ?? props.sourcePath
    const destPath = selectedPath() ? `${selectedPath()}/${fileName}` : fileName

    props.onConfirm(destPath)
  }

  // 检查是否是有效的目标（不能移动到自己的子目录中）
  const isValidDestination = (dirPath: string) => {
    if (props.sourceType === "directory") {
      // 不能移动到自己的子目录中
      return !dirPath.startsWith(props.sourcePath + "/")
    }
    return true
  }

  return (
    <Dialog
      title={`移动${props.sourceType === "directory" ? "文件夹" : "文件"}`}
      fit
    >
      <div class="flex flex-col gap-4 pl-6 pr-2.5 pb-3 min-w-[400px]">
        <div class="flex items-center justify-between">
          <div class="text-14-regular text-text-weak">
            选择目标位置： <span class="text-text-strong font-medium">{props.sourcePath}</span>
          </div>
          <button onClick={props.onClose} class="text-icon-weak hover:text-icon-base">
            <Icon name="close" size="small" />
          </button>
        </div>

        {loading() ? (
          <div class="flex items-center justify-center py-8 text-text-weak">
            <div class="animate-spin mr-2">⟳</div>
            加载中...
          </div>
        ) : (
          <div class="border border-border-base rounded-md max-h-[400px] overflow-y-auto">
            {/* 根目录 */}
            <div
              class={`flex items-center gap-2 px-3 py-2 hover:bg-surface-raised-base-hover cursor-pointer ${selectedPath() === "" ? "bg-surface-base-active" : ""}`}
              onClick={() => selectDir("")}
            >
              <Icon name="folder" size="small" class="text-icon-weak" />
              <span class="text-14-regular text-text-strong flex-1">根目录</span>
            </div>

            {/* 目录树 */}
            <For each={dirs()}>
              {(dir) => (
                <DirectoryItem
                  node={dir}
                  level={0}
                  selectedPath={selectedPath()}
                  expandedDirs={expandedDirs()}
                  onSelect={selectDir}
                  onToggleExpand={toggleExpand}
                  onLoadChildren={loadChildren}
                  isValid={isValidDestination}
                />
              )}
            </For>
          </div>
        )}

        <div class="flex justify-end gap-2 pt-2 border-t border-border-base">
          <Button variant="ghost" size="large" onClick={props.onClose}>
            取消
          </Button>
          <Button variant="primary" size="large" onClick={handleConfirm} disabled={selectedPath() === undefined}>
            确认移动
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

interface DirectoryItemProps {
  node: FileNode
  level: number
  selectedPath: string
  expandedDirs: Set<string>
  onSelect: (path: string) => void
  onToggleExpand: (path: string) => void
  onLoadChildren: (path: string) => Promise<FileNode[]>
  isValid: (path: string) => boolean
}

function DirectoryItem(props: DirectoryItemProps) {
  const [children, setChildren] = createSignal<FileNode[]>([])
  const [loaded, setLoaded] = createSignal(false)

  const isExpanded = () => props.expandedDirs.has(props.node.path)
  const isSelected = () => props.selectedPath === props.node.path
  const isValid = () => props.isValid(props.node.path)

  const handleToggleExpand = async () => {
    if (!isExpanded() && !loaded()) {
      try {
        const dirs = await props.onLoadChildren(props.node.path)
        setChildren(dirs)
        setLoaded(true)
      } catch (error) {
        console.error("加载子目录失败:", error)
      }
    }
    props.onToggleExpand(props.node.path)
  }

  return (
    <Show when={isValid()}>
      <div>
        <div
          class={`flex items-center gap-2 px-3 py-2 hover:bg-surface-raised-base-hover cursor-pointer ${isSelected() ? "bg-surface-base-active" : ""} ${!isValid() ? "opacity-50" : ""}`}
          style="padding-left: calc(12px + var(--level) * 16px)"
          onClick={() => props.onSelect(props.node.path)}
        >
          <button
            class="shrink-0 size-4 flex items-center justify-center text-icon-weak hover:text-icon-base"
            onClick={(e) => {
              e.stopPropagation()
              handleToggleExpand()
            }}
          >
            <Icon name={isExpanded() ? "chevron-down" : "chevron-right"} size="small" />
          </button>
          <FileIcon node={props.node} class="text-icon-weak size-4 shrink-0" />
          <span class="text-14-regular text-text-strong flex-1">{props.node.name}</span>
        </div>

        <Show when={isExpanded() && children().length > 0}>
          <For each={children()}>
            {(child) => (
              <DirectoryItem
                node={child}
                level={props.level + 1}
                selectedPath={props.selectedPath}
                expandedDirs={props.expandedDirs}
                onSelect={props.onSelect}
                onToggleExpand={props.onToggleExpand}
                onLoadChildren={props.onLoadChildren}
                isValid={props.isValid}
              />
            )}
          </For>
        </Show>
      </div>
    </Show>
  )
}
