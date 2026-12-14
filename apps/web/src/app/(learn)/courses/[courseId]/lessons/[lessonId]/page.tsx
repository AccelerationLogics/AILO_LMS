import { LessonPlayerView } from '../../../../../../components/learn/lesson-player-view';

export default async function LessonPlayerPage({
  params,
}: {
  readonly params: Promise<{ readonly courseId: string; readonly lessonId: string }>;
}): Promise<React.JSX.Element> {
  const { courseId, lessonId } = await params;
  return <LessonPlayerView courseId={courseId} lessonId={lessonId} />;
}
