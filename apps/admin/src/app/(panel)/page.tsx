import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@ca/ui';
import { adminMessages } from '../../messages/en';

export default function AdminOverviewPage(): React.JSX.Element {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="accent">{adminMessages.panel.badge}</Badge>
          </div>
          <CardTitle className="pt-2 text-2xl">{adminMessages.panel.heading}</CardTitle>
          <CardDescription>{adminMessages.panel.subheading}</CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            compact
            title={adminMessages.panel.emptyTitle}
            description={adminMessages.panel.emptyDescription}
          />
        </CardContent>
      </Card>
    </div>
  );
}
