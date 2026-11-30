import { Workflow } from "lucide-react";
import { AgentGraphVisualizer } from "@/components/agent-graph-visualizer";
import { Badge } from "@/components/ui/badge";
import {
  DashboardHeaderCard,
  DashboardPageShell,
  DashboardSectionCard,
} from "@/components/ui/dashboard-blocks";

export default function AgentFlowPage() {
  return (
    <DashboardPageShell>
      <DashboardHeaderCard
        icon={<Workflow className="size-5" />}
        meta={
          <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider">
            LangGraph Topology
          </Badge>
        }
        title="LangGraph Agent Orchestrator"
        description="Interactive real-time visualization of TriVisionX autonomous multi-agent graph pipelines."
      />

      <DashboardSectionCard contentClassName="p-2 sm:p-3">
        <AgentGraphVisualizer />
      </DashboardSectionCard>
    </DashboardPageShell>
  );
}
