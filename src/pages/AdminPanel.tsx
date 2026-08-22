import { useCallback, useEffect, useState } from "react";
import { Activity, ClipboardList, RadioTower, ShieldCheck } from "lucide-react";
import Layout from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { AnalyticsSummary, AuditLog, fetchAnalyticsSummary, listAuditLogs } from "@/services/platformService";

const AdminPanel = () => {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [analytics, audit] = await Promise.all([fetchAnalyticsSummary(), listAuditLogs()]);
      setSummary(analytics);
      setAuditLogs(audit.results);
    } catch (error) {
      toast({
        title: "Operations console could not load",
        description: error instanceof Error ? error.message : "Refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Layout>
      <div className="mb-5 flex flex-col gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-tour-primary">
          <ShieldCheck className="h-4 w-4" />
          Admin
        </div>
        <h1 className="text-3xl font-bold">Operations console</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {loading || !summary ? (
          Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-28 rounded-md" />)
        ) : (
          <>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-slate-600">
                  <RadioTower className="h-4 w-4" />
                  Published tours
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold">{summary.published_tour_count}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-slate-600">
                  <Activity className="h-4 w-4" />
                  Scenes
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold">{summary.scene_count}</CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-slate-600">
                  <ClipboardList className="h-4 w-4" />
                  Audit entries
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold">{auditLogs.length}</CardContent>
            </Card>
          </>
        )}
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Recent audit log</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-56 rounded-md" />
          ) : auditLogs.length === 0 ? (
            <p className="text-sm text-slate-600">No audit entries yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Workspace</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Request</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.slice(0, 10).map((log) => (
                  <TableRow key={log.id}>
                    <TableCell><Badge variant="outline">{log.action}</Badge></TableCell>
                    <TableCell>{log.actor_email || "system"}</TableCell>
                    <TableCell>{log.organization_name || "-"}</TableCell>
                    <TableCell>{log.target_type.split(".").pop()} {log.target_id.slice(0, 8)}</TableCell>
                    <TableCell className="font-mono text-xs">{log.request_id || "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </Layout>
  );
};

export default AdminPanel;
