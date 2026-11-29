"use client";

import React from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "./ui/alert-dialog";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { AlertTriangle, Trash2, HelpCircle, ShieldAlert } from "lucide-react";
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
      <AlertDialogContent className="max-w-[400px] rounded-3xl border border-border bg-card/95 backdrop-blur-2xl p-6 shadow-2xl gap-5 flex flex-col items-center overflow-hidden text-card-foreground shadcn-specular-rim">
        {/* Top specular indicator strip */}
        <div
          className={cn(
            "absolute top-0 inset-x-0 h-[3px] pointer-events-none rounded-t-3xl",
            variant === "destructive"
              ? "bg-destructive"
              : "bg-primary"
          )}
        />

        <AlertDialogHeader className="flex flex-col items-center gap-3.5 text-center sm:text-center w-full">
          {/* Circular Icon Shell */}
          <div
            className={cn(
              "flex h-13 w-13 items-center justify-center rounded-2xl shrink-0 border relative transition-all duration-200 shadow-sm",
              variant === "destructive"
                ? "bg-destructive/10 border-destructive/30 text-destructive ring-4 ring-destructive/10"
                : "bg-muted border-border text-foreground ring-4 ring-ring/10"
            )}
          >
            {variant === "destructive" ? (
              <Trash2 className="h-6 w-6 relative z-10" />
            ) : variant === "warning" ? (
              <AlertTriangle className="h-6 w-6 relative z-10" />
            ) : (
              <ShieldAlert className="h-6 w-6 relative z-10" />
            )}
          </div>

          <div className="space-y-2 w-full">
            <AlertDialogTitle className="text-base font-extrabold text-foreground tracking-tight leading-snug">
              {title}
            </AlertDialogTitle>
            
            {/* Warning Message Box */}
            <div className="rounded-xl border border-border bg-muted/40 p-3 text-[12.5px] text-muted-foreground leading-relaxed text-center">
              <AlertDialogDescription className="text-[12.5px] text-muted-foreground leading-relaxed">
                {description}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>

        {/* Footer Buttons */}
        <AlertDialogFooter className="flex flex-row gap-2.5 w-full sm:justify-stretch">
          <AlertDialogPrimitive.Cancel asChild>
            <button
              onClick={onClose}
              className="flex items-center justify-center flex-1 rounded-xl h-10 text-xs font-bold border border-border bg-background hover:bg-accent text-muted-foreground hover:text-foreground cursor-pointer transition-all duration-150 active:scale-[0.98] outline-none select-none"
            >
              {cancelText}
            </button>
          </AlertDialogPrimitive.Cancel>

          <AlertDialogPrimitive.Action asChild>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onConfirm?.();
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 flex-1 rounded-xl h-10 text-xs font-bold shadow-sm cursor-pointer transition-all duration-150 active:scale-[0.98] outline-none select-none",
                variant === "destructive"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              )}
            >
              {variant === "destructive" && <Trash2 className="h-3.5 w-3.5" />}
              <span>{confirmText}</span>
            </button>
          </AlertDialogPrimitive.Action>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
