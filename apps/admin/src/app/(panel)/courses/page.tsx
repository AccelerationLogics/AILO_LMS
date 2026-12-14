import { CourseBuilder } from '../../../components/courses/course-builder';
import { RoleGuard } from '../../../components/role-guard';

export default function CoursesPage(): React.JSX.Element {
  return (
    <RoleGuard route="/courses">
      <CourseBuilder />
    </RoleGuard>
  );
}
