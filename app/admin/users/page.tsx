'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, Button, Table, Badge, Input, Column, Modal } from '@/components/UIComponents';
import { Search, UserPlus, Filter } from 'lucide-react';

type User = {
  id: string;
  phone: string;
  name: string | null;
  role: 'admin' | 'student' | 'parent';
  isVerified: boolean;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};

export default function UsersPage() {
  const searchParams = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [updatingRole, setUpdatingRole] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<{ phone: string; name: string; role: 'admin' | 'student' | 'parent' }>({ phone: '', name: '', role: 'student' });
  const [addError, setAddError] = useState('');
  const [adding, setAdding] = useState(false);
  const [togglingActive, setTogglingActive] = useState<string | null>(null);

  useEffect(() => {
    const s = searchParams.get('search');
    if (s) setSearchTerm(s);
  }, [searchParams]);

  useEffect(() => {
    fetchUsers();
  }, [selectedRole, searchTerm]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedRole !== 'all') params.append('role', selectedRole);
      if (searchTerm) params.append('search', searchTerm);

      const res = await fetch(`/api/admin/users?${params}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers(data.users);
      } else {
        console.error('Error fetching users:', data.error);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async () => {
    setAddError('');
    if (!addForm.phone.trim()) {
      setAddError('شماره موبایل الزامی است');
      return;
    }
    setAdding(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          phone: addForm.phone.trim(),
          name: addForm.name.trim() || undefined,
          role: addForm.role,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowAddModal(false);
        setAddForm({ phone: '', name: '', role: 'student' });
        fetchUsers();
      } else {
        setAddError(data.error || 'خطا در ایجاد کاربر');
      }
    } catch (err) {
      setAddError('خطا در ارتباط با سرور');
    } finally {
      setAdding(false);
    }
  };

  const roleLabels = {
    admin: 'مدیر',
    student: 'دانش‌آموز',
    parent: 'والد',
  };

  const roleEffectHint: Record<string, string> = {
    admin: 'دسترسی کامل پنل مدیر',
    student: 'فقط پنل دانش‌آموز و آزمون‌ها',
    parent: 'فقط پنل والد و گزارش فرزند',
  };

  const toggleUserActive = async (u: User) => {
    const next = !u.isActive;
    const verb = next ? 'فعال' : 'غیرفعال';
    const ok = window.confirm(
      `کاربر «${u.name || u.phone}» ${verb} شود؟\nحذف فیزیکی انجام نمی‌شود؛ فقط ورود مسدود می‌شود.`,
    );
    if (!ok) return;
    try {
      setTogglingActive(u.id);
      const res = await fetch(`/api/admin/users/${u.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: next }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.dependencyCounts && !next) {
          const c = data.dependencyCounts as Record<string, number>;
          const total = Object.values(c).reduce((a, b) => a + b, 0);
          if (total > 0) {
            window.alert(
              `کاربر غیرفعال شد. سوابق مرتبط حفظ شد (کلاس: ${c.classes ?? 0}، آزمون: ${c.managedExamEnrollments ?? 0}، …).`,
            );
          }
        }
        fetchUsers();
      } else {
        alert(data.error || 'خطا در تغییر وضعیت');
      }
    } catch {
      alert('خطا در تغییر وضعیت کاربر');
    } finally {
      setTogglingActive(null);
    }
  };

  const updateUserRole = async (userId: string, newRole: string, prevRole: string) => {
    if (newRole === prevRole) return;
    const ok = window.confirm(
      `نقش به «${roleLabels[newRole as keyof typeof roleLabels]}» تغییر کند؟\n${roleEffectHint[newRole] ?? ''}`,
    );
    if (!ok) {
      fetchUsers();
      return;
    }
    try {
      setUpdatingRole(userId);
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        fetchUsers(); // Refresh list
      } else {
        alert(data.error || 'خطا در تغییر نقش کاربر');
      }
    } catch (error) {
      console.error('Error updating role:', error);
      alert('خطا در تغییر نقش کاربر');
    } finally {
      setUpdatingRole(null);
    }
  };

  const roleColors = {
    admin: 'error',
    student: 'info',
    parent: 'warning',
  } as const;

  const studentFilterShowsAdmin =
    selectedRole === 'student' && !loading && users.some((u) => u.role === 'admin');

  const columns: Column<User>[] = [
    { header: 'نام', accessor: (u) => u.name || '-' },
    { header: 'شماره تلفن', accessor: 'phone' },
    {
      header: 'نقش',
      accessor: (u) => (
        <select
          value={u.role}
          onChange={(e) => updateUserRole(u.id, e.target.value, u.role)}
          disabled={updatingRole === u.id}
          className="px-2 py-1 border border-slate-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="student">دانش‌آموز</option>
          <option value="parent">والد</option>
          <option value="admin">مدیر</option>
        </select>
      ),
    },
    {
      header: 'وضعیت',
      accessor: (u) => (
        <div className="flex flex-col gap-1 items-start">
          <Badge variant={u.isVerified ? 'success' : 'neutral'}>
            {u.isVerified ? 'تایید شده' : 'تایید نشده'}
          </Badge>
          <Badge variant={u.isActive !== false ? 'info' : 'warning'}>
            {u.isActive !== false ? 'فعال' : 'غیرفعال'}
          </Badge>
        </div>
      ),
    },
    {
      header: 'دسترسی',
      accessor: (u) => (
        <Button
          size="sm"
          variant="outline"
          disabled={togglingActive === u.id}
          onClick={() => toggleUserActive(u)}
          aria-label={u.isActive !== false ? `غیرفعال کردن ${u.name || u.phone}` : `فعال کردن ${u.name || u.phone}`}
        >
          {u.isActive !== false ? 'غیرفعال' : 'فعال'}
        </Button>
      ),
    },
    {
      header: 'تاریخ ایجاد',
      accessor: (u) => new Date(u.createdAt).toLocaleDateString('fa-IR'),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-slate-900">کاربران و سطح دسترسی</h1>
        <Button icon={<UserPlus size={18}/>} onClick={() => setShowAddModal(true)}>
          افزودن کاربر جدید
        </Button>
      </div>

      <Card>
        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1 max-w-sm">
              <Input
                placeholder="جستجو بر اساس نام یا شماره..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="all">همه نقش‌ها</option>
              <option value="admin">مدیر</option>
              <option value="student">دانش‌آموز</option>
              <option value="parent">والد</option>
            </select>
            <Button variant="outline" icon={<Filter size={18}/>}>فیلترها</Button>
          </div>

          {studentFilterShowsAdmin ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              فیلتر «دانش‌آموز» است اما حداقل یک کاربر با نقش <strong>مدیر</strong> در نتایج دیده می‌شود.
              برای UAT حساب دانش‌آموز تست باید نقش <code className="text-xs">student</code> داشته باشد (سند اپراتور:
              updates/04/01/UAT-ENV.md).
            </div>
          ) : null}

          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-slate-600">در حال بارگذاری...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              کاربری یافت نشد
            </div>
          ) : (
            <Table data={users} columns={columns} />
          )}
        </div>
      </Card>

      <Modal
        isOpen={showAddModal}
        onClose={() => { setShowAddModal(false); setAddError(''); setAddForm({ phone: '', name: '', role: 'student' }); }}
        title="افزودن کاربر جدید"
      >
        <div className="space-y-4">
          <Input
            label="شماره موبایل"
            placeholder="09123456789"
            value={addForm.phone}
            onChange={(e) => setAddForm((p) => ({ ...p, phone: e.target.value }))}
            dir="ltr"
          />
          <Input
            label="نام (اختیاری)"
            placeholder="نام و نام خانوادگی"
            value={addForm.name}
            onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))}
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">نقش</label>
            <select
              value={addForm.role}
              onChange={(e) => setAddForm((p) => ({ ...p, role: e.target.value as 'admin' | 'student' | 'parent' }))}
              className="w-full h-10 rounded-lg border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="student">دانش‌آموز</option>
              <option value="parent">والد</option>
              <option value="admin">مدیر</option>
            </select>
          </div>
          {addError && <p className="text-sm text-red-600">{addError}</p>}
          <Button onClick={handleAddUser} disabled={adding} className="w-full">
            {adding ? 'در حال ایجاد...' : 'افزودن'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
