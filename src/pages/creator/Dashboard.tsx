import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, BarChart3, Bell, Building2, Camera, Edit, Eye, Plus, Trash2, Users } from "lucide-react";
import Layout from "@/components/Layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  AnalyticsSummary,
  Notification,
  OrganizationSummary,
  fetchAnalyticsSummary,
  listNotifications,
  listOrganizations,
  markNotificationRead,
} from "@/services/platformService";
import { Tour, deleteTour, listMyTours, publishTour, unpublishTour } from "@/services/tourService";

const Dashboard = () => {
  const [tours, setTours] = useState<Tour[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [data, analytics, organizationData, inbox] = await Promise.all([
        listMyTours(),
        fetchAnalyticsSummary(),
        listOrganizations(),
        listNotifications(),
      ]);
      setTours(data.results);
      setSummary(analytics);
      setOrganizations(organizationData.results);
      setNotifications(inbox.results);
    } catch (error) {
      toast({
        title: "Dashboard could not load",
        description: error instanceof Error ? error.message : "Sign in again and retry.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const togglePublish = async (tour: Tour) => {
    try {
      const updated = tour.status === "published" ? await unpublishTour(tour.id) : await publishTour(tour.id);
      setTours((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      toast({ title: updated.status === "published" ? "Tour published" : "Tour returned to draft" });
    } catch (error) {
      toast({
        title: "Publishing failed",
        description: error instanceof Error ? error.message : "Add at least one validated panorama scene first.",
        variant: "destructive",
      });
    }
  };

  const remove = async (tour: Tour) => {
    if (!window.confirm(`Delete "${tour.title}" and its scenes?`)) {
      return;
    }
    await deleteTour(tour.id);
    setTours((current) => current.filter((item) => item.id !== tour.id));
    toast({ title: "Tour deleted" });
  };

  const acknowledge = async (notification: Notification) => {
    try {
      const updated = await markNotificationRead(notification.id);
      setNotifications((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (error) {
      toast({
        title: "Notification could not update",
        description: error instanceof Error ? error.message : "Try again in a moment.",
        variant: "destructive",
      });
    }
  };

  const activeOrganization = organizations[0];

  return (
    <Layout>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Creator dashboard</h1>
          <p className="text-sm text-slate-600">{activeOrganization ? `${activeOrganization.name} workspace` : user?.email}</p>
        </div>
        <Button asChild>
          <Link to="/dashboard/tours/new">
            <Plus className="mr-2 h-4 w-4" />
            New tour
          </Link>
        </Button>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-4">
        {loading || !summary ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-28 rounded-md" />)
        ) : (
          [
            { label: "Tours", value: summary.tour_count, icon: BarChart3 },
            { label: "Published", value: summary.published_tour_count, icon: Eye },
            { label: "Scenes", value: summary.scene_count, icon: Camera },
            { label: "Unread", value: summary.unread_notification_count, icon: Bell },
          ].map((metric) => (
            <Card key={metric.label}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-slate-600">
                  <metric.icon className="h-4 w-4" />
                  {metric.label}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold">{metric.value}</CardContent>
            </Card>
          ))
        )}
      </div>

      <div className="mb-5 grid gap-4 lg:grid-cols-[1.05fr_1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4" />
              Workspace
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {loading ? (
              <Skeleton className="h-24 rounded-md" />
            ) : activeOrganization ? (
              <>
                <div>
                  <p className="font-medium">{activeOrganization.name}</p>
                  <p className="text-slate-600">{activeOrganization.owner_email}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{activeOrganization.my_role}</Badge>
                  <Badge variant="secondary">{activeOrganization.plan}</Badge>
                  <Badge>{activeOrganization.status}</Badge>
                </div>
                <div className="flex items-center gap-4 text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    {activeOrganization.member_count} members
                  </span>
                  <span>{activeOrganization.tour_count} tours</span>
                </div>
              </>
            ) : (
              <p className="text-slate-600">No workspace found.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4" />
              Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading || !summary ? (
              <Skeleton className="h-24 rounded-md" />
            ) : summary.recent_activity.length === 0 ? (
              <p className="text-sm text-slate-600">No activity yet.</p>
            ) : (
              summary.recent_activity.slice(0, 4).map((event) => (
                <div key={event.id} className="border-b pb-2 text-sm last:border-0 last:pb-0">
                  <p className="font-medium">{event.message}</p>
                  <p className="text-xs text-slate-500">{event.actor_email || "system"}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <Skeleton className="h-24 rounded-md" />
            ) : notifications.length === 0 ? (
              <p className="text-sm text-slate-600">No notifications.</p>
            ) : (
              notifications.slice(0, 4).map((notification) => (
                <div key={notification.id} className="flex items-start justify-between gap-3 border-b pb-2 last:border-0 last:pb-0">
                  <div className="text-sm">
                    <p className="font-medium">{notification.title}</p>
                    {notification.body && <p className="text-xs text-slate-500">{notification.body}</p>}
                  </div>
                  {!notification.is_read && (
                    <Button variant="ghost" size="sm" onClick={() => void acknowledge(notification)}>
                      Read
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-36 rounded-md" />)
        ) : tours.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-4 p-6 text-sm text-slate-600">
              <p>Your workspace is empty. Create a tour, add a scene, upload a panorama, then publish when it is ready.</p>
              <Button asChild>
                <Link to="/dashboard/tours/new">
                  <Plus className="mr-2 h-4 w-4" />
                  Create first tour
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          tours.map((tour) => (
            <Card key={tour.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle>{tour.title}</CardTitle>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{tour.description || "No description added yet."}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={tour.status === "published" ? "default" : "secondary"}>{tour.status}</Badge>
                    <Badge variant="outline">{tour.visibility}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Camera className="h-4 w-4" /> {tour.scene_count} scenes
                  </span>
                  <span>{tour.category || "Uncategorized"}</span>
                  {tour.organization_name && <span>{tour.organization_name}</span>}
                  {tour.formatted_address && <span>{tour.formatted_address}</span>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" asChild>
                    <Link to={`/tour/${tour.id}`}>
                      <Eye className="mr-2 h-4 w-4" />
                      Preview
                    </Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link to={`/dashboard/tours/${tour.id}/edit`}>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </Link>
                  </Button>
                  <Button variant={tour.status === "published" ? "secondary" : "default"} onClick={() => void togglePublish(tour)}>
                    {tour.status === "published" ? "Unpublish" : "Publish"}
                  </Button>
                  <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => void remove(tour)}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </Layout>
  );
};

export default Dashboard;
