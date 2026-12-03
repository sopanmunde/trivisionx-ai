"use client";

import { useState } from "react";
import {
  FolderIcon,
  ChevronRight,
  ChevronDown,
  Edit3,
  Trash2,
  MoreHorizontal,
} from "lucide-react";
import ConversationRow from "./ConversationRow";
import { motion, AnimatePresence } from "framer-motion";
import ActionMenu from "./ActionMenu";
import ModernConfirmDialog from "./ModernConfirmDialog";

export default function FolderRow({
  name,
  count,
  conversations = [],
  selectedId,
  onSelect,
  togglePin,
  onDeleteFolder,
  onRenameFolder,
  onDeleteConversation,
  onRenameConversation,
  isExpanded,
  onToggle,
}) {
  const [localExpanded, setLocalExpanded] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const expanded = isExpanded !== undefined ? isExpanded : localExpanded;
  const handleToggle = () => {
    if (onToggle) onToggle();
    else setLocalExpanded((v) => !v);
  };

  const handleRename = () => {
    const newName = prompt(`Rename folder "${name}" to:`, name);
    if (newName && newName.trim() && newName !== name) {
      onRenameFolder?.(name, newName.trim());
    }
  };

  const confirmDelete = () => {
    setDeleteConfirmOpen(false);
    onDeleteFolder?.(name);
  };

  const items = [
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
          onClick={handleToggle}
          className="group/btn flex flex-1 items-center gap-2 text-left min-w-0 rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 cursor-pointer"
        >
          <div className="flex size-4 shrink-0 items-center justify-center">
            {expanded ? (
              <ChevronDown className="size-3.5 text-muted-foreground group-hover/btn:text-foreground transition-colors" />
            ) : (
              <ChevronRight className="size-3.5 text-muted-foreground group-hover/btn:text-foreground transition-colors" />
            )}
          </div>
          <FolderIcon className="size-3.5 shrink-0 text-muted-foreground group-hover/btn:text-foreground transition-colors" />
          <span className="truncate text-[13px] font-medium leading-5 text-sidebar-foreground/85 group-hover/btn:text-foreground transition-colors">
            {name}
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-muted/80 px-1.5 text-[10px] font-medium tabular-nums text-muted-foreground dark:bg-white/[0.06]">
            {count}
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
              aria-label="Folder options"
            >
              <MoreHorizontal className="size-3.5 text-muted-foreground" />
            </button>
          </ActionMenu>
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="ml-5 border-l border-border/60 pl-1 space-y-0.5 py-1">
              {conversations.map((conversation) => (
                <ConversationRow
                  key={conversation.id}
                  data={conversation}
                  active={conversation.id === selectedId}
                  onSelect={() => onSelect(conversation.id)}
                  onTogglePin={() => togglePin(conversation.id)}
                  onDelete={onDeleteConversation}
                  onRename={onRenameConversation}
                />
              ))}
              {conversations.length === 0 && (
                <div className="px-4 py-2 text-[11px] text-muted-foreground/60 italic">
                  Empty folder
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ModernConfirmDialog
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={confirmDelete}
        title="Delete Folder?"
        description={`Are you sure you want to delete the folder "${name}"? This will move all conversations to the root level.`}
        confirmText="Delete"
        variant="destructive"
      />
    </div>
  );
}
