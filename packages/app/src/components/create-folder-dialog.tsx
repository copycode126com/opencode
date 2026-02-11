import { createSignal } from "solid-js"
import { Dialog } from "@opencode-ai/ui/dialog"
import { Button } from "@opencode-ai/ui/button"
import { TextField } from "@opencode-ai/ui/text-field"

interface CreateFolderDialogProps {
  parentPath: string
  onClose: () => void
  onConfirm: (folderName: string) => void
}

export function CreateFolderDialog(props: CreateFolderDialogProps) {
  const [folderName, setFolderName] = createSignal("")
  const [error, setError] = createSignal("")

  const handleConfirm = () => {
    const name = folderName().trim()

    if (!name) {
      setError("请输入文件夹名称")
      return
    }

    // 验证文件夹名称
    if (/[\\/:*?"<>|]/.test(name)) {
      setError("文件夹名称不能包含 \\ / : * ? \" < > |")
      return
    }

    if (name === "." || name === "..") {
      setError("文件夹名称不能是 . 或 ..")
      return
    }

    props.onConfirm(name)
  }

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      handleConfirm()
    }
  }

  return (
    <Dialog title="创建文件夹" fit>
      <div class="flex flex-col gap-4 pl-6 pr-2.5 pb-3 min-w-[400px]">
        <div class="text-14-regular text-text-weak">
          在 <span class="text-text-strong font-medium">{props.parentPath || "根目录"}</span> 下创建新文件夹
        </div>

        <div class="flex flex-col gap-2">
          <TextField
            value={folderName()}
            onChange={(value) => {
              setFolderName(value)
              setError("")
            }}
            onKeyDown={handleKeyDown}
            placeholder="请输入文件夹名称"
            error={error()}
          />
          {error() && <div class="text-12-regular text-text-weaker">{error()}</div>}
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-border-base">
          <Button variant="ghost" size="large" onClick={props.onClose}>
            取消
          </Button>
          <Button variant="primary" size="large" onClick={handleConfirm}>
            确认创建
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
