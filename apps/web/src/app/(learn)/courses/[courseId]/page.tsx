import { CourseDetailView } from '../../../../components/learn/course-detail-view';

export default async function CourseDetailPage({
  params,
}: {
  readonly params: Promise<{ readonly courseId: string }>;
}): Promise<React.JSX.Element> {
  const { courseId } = await params;
  return <CourseDetailView courseId={courseId} />;
}
