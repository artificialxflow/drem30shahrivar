import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyJWT } from '@/lib/auth';
import { AdminLayout } from '@/components/layouts/AdminLayout';

export default async function AdminLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = (await cookies()).get('auth_token')?.value;
  if (!token) {
    redirect('/login?redirect=/admin/dashboard');
  }
  const payload = await verifyJWT(token);
  if (!payload) {
    redirect('/login?redirect=/admin/dashboard');
  }
  if (payload.role === 'student' || payload.role === 'parent') {
    const dest = payload.role === 'parent' ? '/parent/dashboard' : '/student/dashboard';
    redirect(`${dest}?access=admin_denied`);
  }
  return <AdminLayout>{children}</AdminLayout>;
}
