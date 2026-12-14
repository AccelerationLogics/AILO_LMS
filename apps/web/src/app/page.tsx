import Link from 'next/link';
import {
  Badge,
  brandConfig,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SidebarShell,
} from '@ca/ui';
import { studentShellNavItems } from '../lib/navigation';
import { webMessages } from '../messages/en';

const PORTAL_SECTIONS = [
  {
    key: 'learn',
    href: '/courses',
    title: webMessages.home.sections.learnTitle,
    description: webMessages.home.sections.learnDescription,
    cta: webMessages.home.sections.learnCta,
  },
  {
    key: 'exam',
    href: '/exams',
    title: webMessages.home.sections.examTitle,
    description: webMessages.home.sections.examDescription,
    cta: webMessages.home.sections.examCta,
  },
  {
    key: 'support',
    href: '/support',
    title: webMessages.home.sections.supportTitle,
    description: webMessages.home.sections.supportDescription,
    cta: webMessages.home.sections.supportCta,
  },
  {
    key: 'auth',
    href: '/login',
    title: webMessages.home.sections.authTitle,
    description: webMessages.home.sections.authDescription,
    cta: webMessages.home.sections.authCta,
  },
] as const;

export default function StudentHomePage(): React.JSX.Element {
  return (
    <SidebarShell
      title={webMessages.home.pageTitle}
      navItems={studentShellNavItems}
      currentPath="/"
      menuLabel={webMessages.nav.openMenu}
      closeMenuLabel={webMessages.nav.closeMenu}
      navAriaLabel={webMessages.nav.ariaLabel}
      headerActions={
        <Button asChild size="sm">
          <Link href="/login">{webMessages.home.ctaLogin}</Link>
        </Button>
      }
      sidebarFooter={
        <p className="text-xs text-muted-foreground">
          {webMessages.footer.needHelp}{' '}
          <a href={`mailto:${brandConfig.supportEmail}`} className="underline">
            {brandConfig.supportEmail}
          </a>
        </p>
      }
    >
      <div className="space-y-6">
        <section className="rounded-xl border bg-card p-6 shadow-sm">
          <Badge variant="accent">{webMessages.home.badge}</Badge>
          <h2 className="mt-3 font-heading text-2xl font-bold tracking-tight sm:text-3xl">
            {webMessages.home.heading}
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
            {webMessages.home.subheading}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/courses">{webMessages.home.ctaBrowse}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/login">{webMessages.home.ctaLogin}</Link>
            </Button>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          {PORTAL_SECTIONS.map((section) => (
            <Card key={section.key} className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle>{section.title}</CardTitle>
                <CardDescription>{section.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="secondary" size="sm">
                  <Link href={section.href}>{section.cta}</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>
      </div>
    </SidebarShell>
  );
}
