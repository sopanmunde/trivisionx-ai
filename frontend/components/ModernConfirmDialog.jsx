"use client";

import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";
import { buttonVariants } from "./ui/button";
import { AlertTriangle, Trash2, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ModernConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "Are you sure?",
  description = "This action cannot be undone.",
  confirmText = "Delete",
  cancelText = "Cancel",
  variant = "destructive", // 'destructive', 'warning', 'info'
}) {
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="max-w-[420px] rounded-xl border border-border bg-card p-6 shadow-lg gap-5 text-card-foreground">
        <AlertDialogHeader className="items-center text-center sm:text-center gap-3">
          <div
            className={cn(
              "mx-auto flex size-12 items-center justify-center rounded-full border",
              variant === "destructive"
                ? "bg-destructive/10 border-destructive/20 text-destructive"
                : "bg-muted border-border text-foreground"
            )}
          >
            {variant === "destructive" ? (
              <Trash2 className="size-5" />
            ) : variant === "warning" ? (
              <AlertTriangle className="size-5" />
            ) : (
              <ShieldAlert className="size-5" />
            )}
          </div>

          <div className="space-y-2 w-full">
            <AlertDialogTitle className="text-base font-semibold text-foreground tracking-tight">
              {title}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed text-center">
              {description}
            </AlertDialogDescription>
          </div>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex-row gap-2.5 w-full sm:justify-stretch">
          <AlertDialogCancel
            onClick={onClose}
            className="flex-1 h-9 text-xs font-semibold cursor-pointer"
          >
            {cancelText}
          </AlertDialogCancel>

          <AlertDialogAction
            onClick={(e) => {
              e.stopPropagation();
              onConfirm?.();
            }}
            className={cn(
              buttonVariants({
                variant: variant === "destructive" ? "destructive" : "default",
              }),
              "flex-1 h-9 text-xs font-semibold gap-1.5 cursor-pointer"
            )}
          >
            {variant === "destructive" && <Trash2 className="size-3.5" />}
            <span>{confirmText}</span>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
