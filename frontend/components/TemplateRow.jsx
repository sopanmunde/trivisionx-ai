"use client";

import { useState } from "react";
import { FileText, MoreHorizontal, Copy, Edit3, Trash2 } from "lucide-react";
import ActionMenu from "./ActionMenu";
import ModernConfirmDialog from "./ModernConfirmDialog";

export default function TemplateRow({
  template,
  onUseTemplate,
  onEditTemplate,
  onRenameTemplate,
  onDeleteTemplate,
}) {
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const handleRename = () => {
    const newName = prompt(
      `Rename template "${template.name}" to:`,
      template.name,
    );
    if (newName && newName.trim() && newName !== template.name) {
      onRenameTemplate?.(template.id, newName.trim());
    }
  };

  const confirmDelete = () => {
    setDeleteConfirmOpen(false);
    onDeleteTemplate?.(template.id);
  };

  const items = [
    {
      icon: Copy,
      label: "Use Template",
      onClick: () => onUseTemplate?.(template),
    },
    {
      icon: Edit3,
      label: "Edit",
      onClick: () => onEditTemplate?.(template),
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
    <div className="group">
      <div className="flex items-center justify-between rounded-md border border-transparent px-2 py-1.5 text-[13px] transition-colors duration-150 hover:bg-sidebar-accent/70">
        <button
          type="button"
          onClick={() => onUseTemplate?.(template)}
          className="group/btn flex flex-1 items-center gap-2 text-left min-w-0 rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
          title={`Use template: ${template.snippet}`}
        >
          <FileText className="size-3.5 shrink-0 text-muted-foreground group-hover/btn:text-foreground transition-colors" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium leading-5 text-sidebar-foreground/90 group-hover/btn:text-foreground transition-colors">
              {template.name}
            </div>
            <div className="truncate text-[11.5px] leading-4 text-muted-foreground transition-colors">
              {template.snippet}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1">
          <span className="hidden group-hover:inline text-[11px] font-medium text-muted-foreground px-1">
            Use
          </span>

          <ActionMenu
            items={items}
            side="right"
            align="start"
            sideOffset={12}
          >
            <button
              type="button"
              onClick={(e) => e.stopPropagation()}
              className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 p-1 rounded-md hover:bg-background/70 transition-opacity focus-visible:outline-none focus-visible:ring-[2px] focus-visible:ring-ring/50 cursor-pointer"
              aria-label="Template options"
            >
              <MoreHorizontal className="size-3.5 text-muted-foreground" />
            </button>
          </ActionMenu>
        </div>
      </div>

      <ModernConfirmDialog
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title="Delete Template?"
        description={`Are you sure you want to delete the template "${template.name}"? This template will be permanently removed.`}
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  );
}
