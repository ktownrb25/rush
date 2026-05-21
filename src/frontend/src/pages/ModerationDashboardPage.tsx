import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertTriangle,
  Ban,
  Eye,
  FileText,
  MessageSquare,
  Radio,
  Shield,
  User as UserIcon,
  Video,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ReportStatus } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGetContentReports,
  useIsCallerAdmin,
  useUpdateReportStatus,
} from "../hooks/useQueries";

export default function ModerationDashboardPage() {
  const { identity } = useInternetIdentity();
  const { data: isAdmin } = useIsCallerAdmin();
  const { data: reports } = useGetContentReports();
  const updateReportStatus = useUpdateReportStatus();

  const [_selectedReport, setSelectedReport] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<ReportStatus>(
    ReportStatus.reviewed,
  );
  const [moderatorNotes, setModeratorNotes] = useState("");

  if (!identity) {
    return (
      <div className="container py-8 text-center">
        <Shield className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Login Required</h2>
        <p className="text-muted-foreground">
          Please login to access moderation tools
        </p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container py-8 text-center">
        <Shield className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Admin Access Required</h2>
        <p className="text-muted-foreground">
          Only administrators can access the moderation dashboard
        </p>
      </div>
    );
  }

  const pendingReports =
    reports?.filter((r) => r.status === ReportStatus.pending) || [];
  const reviewedReports =
    reports?.filter((r) => r.status === ReportStatus.reviewed) || [];
  const resolvedReports =
    reports?.filter((r) => r.status === ReportStatus.resolved) || [];

  const handleUpdateReport = async (reportId: string) => {
    try {
      await updateReportStatus.mutateAsync({
        reportId,
        status: newStatus,
        moderatorNotes: moderatorNotes || null,
      });
      toast.success("Report status updated");
      setSelectedReport(null);
      setModeratorNotes("");
    } catch (_error) {
      toast.error("Failed to update report status");
    }
  };

  const getContentTypeIcon = (contentType: any) => {
    if (contentType.video) return <Video className="h-4 w-4" />;
    if (contentType.comment) return <MessageSquare className="h-4 w-4" />;
    if (contentType.stream) return <Radio className="h-4 w-4" />;
    if (contentType.forumPost) return <FileText className="h-4 w-4" />;
    if (contentType.user) return <UserIcon className="h-4 w-4" />;
    return <AlertTriangle className="h-4 w-4" />;
  };

  const getCategoryBadge = (category: any) => {
    const categoryName =
      category === "harassment"
        ? "harassment"
        : category === "spam"
          ? "spam"
          : category === "inappropriateContent"
            ? "inappropriateContent"
            : "copyright";
    const variants: Record<string, "default" | "destructive" | "secondary"> = {
      harassment: "destructive",
      spam: "secondary",
      inappropriateContent: "destructive",
      copyright: "default",
    };
    return (
      <Badge variant={variants[categoryName] || "default"}>
        {categoryName}
      </Badge>
    );
  };

  return (
    <div className="container py-8">
      <div className="flex items-center gap-3 mb-8">
        <img
          src="/assets/generated/moderation-icon-transparent.dim_64x64.png"
          alt="Moderation"
          className="h-10 w-10"
        />
        <div>
          <h1 className="text-4xl font-bold">Moderation Dashboard</h1>
          <p className="text-muted-foreground">
            Review and manage reported content
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Reports
            </CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingReports.length}</div>
            <p className="text-xs text-muted-foreground">Awaiting review</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Under Review</CardTitle>
            <Eye className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reviewedReports.length}</div>
            <p className="text-xs text-muted-foreground">Being investigated</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resolved</CardTitle>
            <Shield className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{resolvedReports.length}</div>
            <p className="text-xs text-muted-foreground">Actions taken</p>
          </CardContent>
        </Card>
      </div>

      <Alert className="mb-6">
        <Ban className="h-4 w-4" />
        <AlertDescription>
          <strong>Note:</strong> Moderation actions history is tracked in the
          backend. Use the report management system to review and resolve
          content issues.
        </AlertDescription>
      </Alert>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending">
            Pending ({pendingReports.length})
          </TabsTrigger>
          <TabsTrigger value="reviewed">
            Under Review ({reviewedReports.length})
          </TabsTrigger>
          <TabsTrigger value="resolved">
            Resolved ({resolvedReports.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Pending Reports</CardTitle>
              <CardDescription>
                Reports awaiting moderator review
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingReports.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Shield className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No pending reports</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getContentTypeIcon(report.reportedContent)}
                            <span className="text-sm">
                              {Object.keys(report.reportedContent)[0]}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getCategoryBadge(report.category)}
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {report.description}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(
                            Number(report.timestamp) / 1000000,
                          ).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedReport(report.id)}
                              >
                                Review
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Review Report</DialogTitle>
                                <DialogDescription>
                                  Update the status and add moderator notes
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div>
                                  <p className="text-sm font-medium mb-2">
                                    Report Details
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    {report.description}
                                  </p>
                                </div>
                                <div className="space-y-2">
                                  <label
                                    htmlFor="new-status"
                                    className="text-sm font-medium"
                                  >
                                    New Status
                                  </label>
                                  <Select
                                    value={newStatus}
                                    onValueChange={(value) =>
                                      setNewStatus(value as ReportStatus)
                                    }
                                  >
                                    <SelectTrigger id="new-status">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value={ReportStatus.reviewed}>
                                        Under Review
                                      </SelectItem>
                                      <SelectItem value={ReportStatus.resolved}>
                                        Resolved
                                      </SelectItem>
                                      <SelectItem
                                        value={ReportStatus.dismissed}
                                      >
                                        Dismissed
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-2">
                                  <label
                                    htmlFor="moderator-notes"
                                    className="text-sm font-medium"
                                  >
                                    Moderator Notes
                                  </label>
                                  <Textarea
                                    id="moderator-notes"
                                    placeholder="Add notes about your decision..."
                                    value={moderatorNotes}
                                    onChange={(e) =>
                                      setModeratorNotes(e.target.value)
                                    }
                                    rows={4}
                                  />
                                </div>
                                <Button
                                  onClick={() => handleUpdateReport(report.id)}
                                  disabled={updateReportStatus.isPending}
                                  className="w-full"
                                >
                                  {updateReportStatus.isPending
                                    ? "Updating..."
                                    : "Update Report"}
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reviewed" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Under Review</CardTitle>
              <CardDescription>
                Reports currently being investigated
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reviewedReports.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Eye className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No reports under review</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Notes</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reviewedReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getContentTypeIcon(report.reportedContent)}
                            <span className="text-sm">
                              {Object.keys(report.reportedContent)[0]}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getCategoryBadge(report.category)}
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {report.description}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                          {report.moderatorNotes || "No notes"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(
                            Number(report.timestamp) / 1000000,
                          ).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resolved" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Resolved Reports</CardTitle>
              <CardDescription>
                Reports that have been addressed
              </CardDescription>
            </CardHeader>
            <CardContent>
              {resolvedReports.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Shield className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No resolved reports</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Resolution Notes</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {resolvedReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getContentTypeIcon(report.reportedContent)}
                            <span className="text-sm">
                              {Object.keys(report.reportedContent)[0]}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {getCategoryBadge(report.category)}
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {report.description}
                        </TableCell>
                        <TableCell className="max-w-xs truncate text-sm text-muted-foreground">
                          {report.moderatorNotes || "No notes"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(
                            Number(report.timestamp) / 1000000,
                          ).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
