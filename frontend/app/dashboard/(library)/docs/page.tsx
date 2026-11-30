"use client";

import { FileText } from "lucide-react"
import { DashboardDocsTable } from "@/components/DashboardDocsTable"
import DocumentViewerDemo from "@/components/DocumentViewerDemo"
import { Badge } from "@/components/ui/badge"
import {
  DashboardHeaderCard,
  DashboardPageShell,
  DashboardSectionCard,
} from "@/components/ui/dashboard-blocks"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function DashboardDocsPage() {
  return (
    <DashboardPageShell>
      <DashboardHeaderCard
        icon={<FileText className="size-5" />}
        meta={
          <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider">
            Pinecone Knowledge Vault
          </Badge>
        }
        title="Document Library & Vector Store"
        description="Browse and manage your uploaded research documents, semantic vectors, and conversation contexts with sub-20ms MMR retrieval."
      />

      <Tabs defaultValue="library" className="w-full space-y-5">
        <TabsList className="p-1 rounded-xl bg-card border border-border/80 shadow-xs">
          <TabsTrigger value="library" className="rounded-lg text-xs font-semibold">Library Table</TabsTrigger>
          <TabsTrigger value="viewer" className="rounded-lg text-xs font-semibold">Document Viewer</TabsTrigger>
        </TabsList>

        <TabsContent value="library" className="mt-0">
          <DashboardSectionCard contentClassName="p-4 sm:p-6">
            <DashboardDocsTable />
          </DashboardSectionCard>
        </TabsContent>

        <TabsContent value="viewer" className="mt-0">
          <DashboardSectionCard contentClassName="p-4 sm:p-6">
            <DocumentViewerDemo />
          </DashboardSectionCard>
        </TabsContent>
      </Tabs>
    </DashboardPageShell>
  )
}

