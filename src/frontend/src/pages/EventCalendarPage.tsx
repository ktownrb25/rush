import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Calendar, Clock, Plus, Radio, Users } from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

export default function EventCalendarPage() {
  const { identity } = useInternetIdentity();

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <img
            src="/assets/generated/calendar-event-icon-transparent.dim_64x64.png"
            alt="Calendar"
            className="h-10 w-10"
          />
          <div>
            <h1 className="text-4xl font-bold">Event Calendar</h1>
            <p className="text-muted-foreground">
              Upcoming scheduled streams and platform events
            </p>
          </div>
        </div>
        {identity && (
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Schedule Stream
          </Button>
        )}
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Upcoming Events
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">Next 7 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Your RSVPs</CardTitle>
            <img
              src="/assets/generated/rsvp-icon-transparent.dim_48x48.png"
              alt="RSVP"
              className="h-4 w-4"
            />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Events you're attending
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Your Scheduled
            </CardTitle>
            <img
              src="/assets/generated/schedule-icon-transparent.dim_64x64.png"
              alt="Schedule"
              className="h-4 w-4"
            />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Streams you scheduled
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Coming Soon</CardTitle>
          <CardDescription>
            Stream scheduling and event calendar features are being developed
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <img
              src="/assets/generated/calendar-event-icon-transparent.dim_64x64.png"
              alt="Calendar"
              className="h-24 w-24 mx-auto mb-6 opacity-50"
            />
            <h3 className="text-xl font-semibold mb-2">
              Event Calendar Coming Soon
            </h3>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              Schedule your streams in advance, allow viewers to RSVP, and get
              automatic reminders before your events start.
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <span>Schedule streams</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <span>RSVP system</span>
              </div>
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-primary" />
                <span>Automatic reminders</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
