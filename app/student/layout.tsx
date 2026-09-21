import { StudentLayout } from '@/components/layouts/StudentLayout';

export default function StudentLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StudentLayout>{children}</StudentLayout>;
}

