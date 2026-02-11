import { Icon } from "@opencode-ai/ui/icon"
import { Button } from "@opencode-ai/ui/button"

interface NewFileMenuProps {
  onUpload: () => void
  onCreateFolder: () => void
}

export function NewFileMenu(props: NewFileMenuProps) {
  return (
    <div class="flex flex-col gap-0.5 p-1 min-w-[160px] bg-surface-raised-base border border-border-base rounded-md shadow-lg">
      <button
        class="flex items-center gap-2 px-3 py-2 hover:bg-surface-raised-base-hover rounded-md text-left text-14-regular text-text-strong"
        onClick={props.onUpload}
      >
        <Icon name="cloud-upload" size="small" class="text-icon-weak" />
        <span>上传文件</span>
      </button>
      <button
        class="flex items-center gap-2 px-3 py-2 hover:bg-surface-raised-base-hover rounded-md text-left text-14-regular text-text-strong"
        onClick={props.onCreateFolder}
      >
        <Icon name="folder" size="small" class="text-icon-weak" />
        <span>创建文件夹</span>
      </button>
    </div>
  )
}
