import { useState } from 'react';

import { EditContributionForm } from '@/components/goals/EditContributionForm';
import { ResponsiveDialog } from '@/components/layout/ResponsiveDialog';
import { ContributionRow } from '@/components/shared/ContributionRow';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/formatters';
import type { ProgressEvent } from '@/types/app-data';

export function GoalHistoryCard({ events }: { events: ProgressEvent[] }) {
  const [editingEvent, setEditingEvent] = useState<ProgressEvent | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingSession, setEditingSession] = useState(0);
  const stopEditing = () => setIsEditing(false);

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>
          <h2>Contribution history</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No contributions yet. Ones you add on Home and scheduled ones show up here.
          </p>
        ) : (
          <ul className="flex flex-col">
            {events.map((event) => (
              <ContributionRow
                key={event.id}
                event={event}
                onEdit={() => {
                  setEditingEvent(event);
                  setEditingSession((session) => session + 1);
                  setIsEditing(true);
                }}
              />
            ))}
          </ul>
        )}
      </CardContent>
      <ResponsiveDialog
        open={isEditing && editingEvent !== null}
        onOpenChange={(open) => !open && stopEditing()}
        title="Edit contribution"
        description={editingEvent ? formatDate(editingEvent.eventDate) : ''}
      >
        {editingEvent && (
          <EditContributionForm key={editingSession} event={editingEvent} onDone={stopEditing} />
        )}
      </ResponsiveDialog>
    </Card>
  );
}
