"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, FileText, Scissors, Cpu, Database } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "parsing", label: "File Parsing", icon: FileText, desc: "Extracting text" },
  { id: "chunking", label: "Chunking", icon: Scissors, desc: "Semantic splitting" },
  { id: "embedding", label: "Embedding", icon: Cpu, desc: "Vector generation" },
  { id: "indexing", label: "Vector Store", icon: Database, desc: "Pinecone indexing" },
];

export default function RagPipelineVisualizer({ currentStage, progress, chunks }) {
  const [activeStepIndex, setActiveStepIndex] = useState(-1);

  useEffect(() => {
    if (currentStage === "done") {
      setActiveStepIndex(STEPS.length);
    } else {
      const index = STEPS.findIndex((s) => s.id === currentStage);
      if (index !== -1) setActiveStepIndex(index);
    }
  }, [currentStage]);

  return (
    <div className="w-full rounded-xl border border-border bg-card dark:bg-[radial-gradient(120%_110%_at_50%_0%,oklab(0.999998_0_0_/_0.045)_0%,transparent_72%)] text-card-foreground p-6 shadow-xs">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h3 className="text-[14px] font-semibold text-foreground">
            {currentStage === "done" ? "Processing Complete" : "Processing Document"}
          </h3>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {currentStage === "done"
              ? "Document successfully indexed into Pinecone."
              : "Running ingestion pipeline..."}
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/70 text-foreground border border-border dark:bg-white/[0.06] dark:border-white/10">
          <Database className="h-5 w-5" />
        </div>
      </div>

      <div className="relative">
        {/* Progress Bar Track */}
        <div className="absolute left-6 top-1/2 -mt-px h-0.5 w-[calc(100%-3rem)] bg-muted">
          <motion.div
            className="h-full bg-primary transition-all duration-500 ease-out"
            initial={{ width: "0%" }}
            animate={{ width: `${progress}%` }}
          />
        </div>

        {/* Steps */}
        <div className="relative flex justify-between">
          {STEPS.map((step, index) => {
            const isCompleted = index < activeStepIndex;
            const isCurrent = index === activeStepIndex;
            const isPending = index > activeStepIndex;

            return (
              <div key={step.id} className="flex flex-col items-center">
                <motion.div
                  initial={false}
                  animate={{
                    scale: isCurrent ? 1.1 : 1,
                  }}
                  className={cn(
                    "relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border-2 transition-colors duration-300",
                    isCompleted
                      ? "bg-primary border-primary text-primary-foreground"
                      : isCurrent
                        ? "border-primary bg-background text-foreground shadow-sm"
                        : "border-transparent bg-muted text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    >
                      <Check className="h-5 w-5" />
                    </motion.div>
                  ) : (
                    <step.icon className="h-5 w-5" />
                  )}

                  {isCurrent && (
                    <motion.div
                      layoutId="pulse"
                      className="absolute -inset-2 rounded-2xl border border-ring/40"
                      animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                  )}
                </motion.div>
                <div className="mt-3 flex flex-col items-center text-center">
                  <span
                    className={cn(
                      "text-[12px] font-semibold transition-colors duration-300",
                      isCompleted || isCurrent
                        ? "text-foreground"
                        : "text-muted-foreground"
                    )}
                  >
                    {step.label}
                  </span>
                  <span className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                    {step.desc}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
