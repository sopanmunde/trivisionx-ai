"use client";

import { useState } from "react";
import { MoreHorizontal, Pin, Edit3, Trash2 } from "lucide-react";
import { cls } from "./utils";
import ActionMenu from "./ActionMenu";
import ModernConfirmDialog from "./ModernConfirmDialog";

export default function ConversationRow({
  data,
  active,
  onSelect,
  onTogglePin,
  onDelete,
  onRename,
}) {
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const handleRename = () => {
    const newName = prompt(`Rename chat "${data.title}" to:`, data.title);
    if (newName && newName.trim() && newName !== data.title) {
      onRename?.(data.id, newName.trim());
    }
  };

  const confirmDelete = () => {
    setDeleteConfirmOpen(false);
    onDelete?.(data.id);
  };

  const items = [
    {
      icon: Pin,
      label: data.pinned ? "Unpin" : "Pin",
      onClick: () => onTogglePin?.(),
    },
    {
      icon: Edit3,
      label: "Rename",
      onClick: handleRename,
    },
    { separator: true },
    {
      icon: Trash2,
      label: "Delete",
      danger: true,
      onClick: () => setDeleteConfirmOpen(true),
    },
  ];

  return (
    <div className="group relative">
      <div
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect();
          }
        }}
        className={cls(
          "relative flex w-full items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          active
            ? "border-sidebar-border bg-sidebar-accent text-foreground shadow-2xs font-medium"
            : "border-transparent text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
        )}
      >
        {active && (
          <div className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-foreground" />
        )}

        <div className="min-w-0 flex-1 pl-1">
          <span className="block truncate text-[13px] font-medium leading-5">
            {data.title}
          </span>
        </div>

        <ActionMenu
          items={items}
          side="right"
          align="start"
          sideOffset={12}
        >
          <button
            type="button"
            onClick={(e) => e.stopPropagation()}
            className="rounded-md p-1 text-muted-foreground opacity-0 transition-opacity duration-150 hover:bg-background/70 hover:text-foreground group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-[2px] focus-visible:ring-ring/50 cursor-pointer"
            aria-label="Chat options"
          >
            <MoreHorizontal className="size-3.5" />
          </button>
        </ActionMenu>

        <ModernConfirmDialog
          isOpen={deleteConfirmOpen}
          onClose={() => setDeleteConfirmOpen(false)}
          onConfirm={confirmDelete}
          title="Delete Chat?"
          description={`Are you sure you want to delete "${data.title}"? This conversation will be permanently removed.`}
          confirmText="Delete"
          variant="destructive"
        />
      </div>
    </div>
  );
}
