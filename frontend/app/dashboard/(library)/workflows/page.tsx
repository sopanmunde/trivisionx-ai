import { AutomationStudio } from "@/components/AutomationStudio";
import { DashboardPageShell } from "@/components/ui/dashboard-blocks";

export default function WorkflowsPage() {
  return (
    <DashboardPageShell
      variant="workspace"
      maxWidth="wide"
      className="h-[calc(100vh-1rem)] min-h-[680px] p-2 sm:p-3 lg:p-4"
    >
      <AutomationStudio
        initialMode="select"
        className="min-h-0 flex-1 rounded-2xl border border-border bg-card shadow-sm"
      />
    </DashboardPageShell>
  );
}
