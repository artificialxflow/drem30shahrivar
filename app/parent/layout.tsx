import { ParentLayout } from '@/components/layouts/ParentLayout';

export default function ParentLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ParentLayout>{children}</ParentLayout>;
}

