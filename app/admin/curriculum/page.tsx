'use client';

import React, { useCallback, useState } from 'react';
import { Card, Button, Badge } from '@/components/UIComponents';
import { Folder, FileText, Plus, Trash2, ChevronDown, ChevronLeft } from 'lucide-react';
import { trackAction } from '@/lib/actionEvents';
import type { CurriculumTreeNode } from '@/lib/curriculum/buildTree';

export default function CurriculumPage() {
  const [tree, setTree] = useState<CurriculumTreeNode[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  const loadTree = useCallback(async () => {
    const d = await fetch('/api/admin/curriculum').then((r) => r.json()).catch(() => ({ tree: [] }));
    setTree(d.tree || []);
  }, []);

  React.useEffect(() => {
    loadTree();
  }, [loadTree]);

  const selectedSubject = React.useMemo(() => {
    const find = (nodes: CurriculumTreeNode[]): CurriculumTreeNode | null => {
      for (const n of nodes) {
        if (n.id === selectedSubjectId) return n;
        const inChild = find(n.children);
        if (inChild) return inChild;
      }
      return null;
    };
    return selectedSubjectId ? find(tree) : null;
  }, [tree, selectedSubjectId]);

  const addItem = async (
    type: 'grade' | 'subject' | 'chapter',
    parentId?: string,
    gradeKey?: string | null,
  ) => {
    const title = window.prompt(
      type === 'grade' ? 'نام پایه جدید' : type === 'subject' ? 'نام درس جدید' : 'نام فصل جدید',
    );
    if (!title) return;
    const res = await fetch('/api/admin/curriculum', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, title, parentId, gradeKey }),
    });
    if (!res.ok) return;
    await trackAction('curriculum.add_item', 'success', 'admin/curriculum', { type });
    await loadTree();
    if (type === 'subject' && parentId) {
      setExpanded((e) => ({ ...e, [parentId]: true }));
    }
  };

  const removeItem = async (id: string) => {
    if (!window.confirm('این مورد و زیرمجموعه‌هایش حذف شوند؟')) return;
    await fetch(`/api/admin/curriculum/${id}`, { method: 'DELETE' });
    await trackAction('curriculum.delete_item', 'success', 'admin/curriculum', { id });
    if (selectedSubjectId === id) setSelectedSubjectId(null);
    await loadTree();
  };

  const toggle = (id: string) => {
    setExpanded((e) => ({ ...e, [id]: !e[id] }));
  };

  const renderGrade = (grade: CurriculumTreeNode) => {
    const isOpen = expanded[grade.id];
    const subjects = grade.children.filter((c) => c.type === 'subject');
    return (
      <div key={grade.id} className="mb-2">
        <div
          className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors ${
            isOpen ? 'bg-primary/5 text-primary' : 'hover:bg-slate-50 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2 font-medium flex-1" onClick={() => toggle(grade.id)}>
            <Folder size={18} className={isOpen ? 'fill-primary' : 'fill-slate-300'} />
            {grade.title}
            {isOpen ? <ChevronDown size={16} /> : <ChevronLeft size={16} />}
          </div>
          <button
            type="button"
            className="text-slate-400 hover:text-red-600 p-1"
            onClick={() => removeItem(grade.id)}
            aria-label="حذف پایه"
          >
            <Trash2 size={16} />
          </button>
        </div>
        {isOpen && (
          <div className="mr-6 mt-1 space-y-1 border-r-2 border-slate-100 pr-2">
            {subjects.length === 0 ? (
              <p className="text-xs text-slate-400 py-2 pr-2">درسی تعریف نشده است.</p>
            ) : (
              subjects.map((sub) => (
                <div
                  key={sub.id}
                  className={`flex items-center justify-between p-2 rounded cursor-pointer text-sm ${
                    selectedSubjectId === sub.id ? 'bg-blue-50 text-blue-800' : 'hover:bg-slate-50'
                  }`}
                  onClick={() => setSelectedSubjectId(sub.id)}
                >
                  <span>{sub.title}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral">{sub.children.filter((c) => c.type === 'chapter').length} فصل</Badge>
                    <button type="button" className="text-slate-400 hover:text-red-600" onClick={(e) => { e.stopPropagation(); removeItem(sub.id); }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
            <Button
              size="sm"
              variant="ghost"
              className="w-full justify-start text-xs text-primary"
              icon={<Plus size={14} />}
              onClick={() => addItem('subject', grade.id, grade.gradeKey)}
            >
              افزودن درس
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">مدیریت محتوا و دروس</h1>
        <p className="text-slate-500 mt-1">ساختار درختی دروس و مباحث (ذخیره در پایگاه داده)</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-1" noPadding>
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
            <h2 className="font-bold text-slate-700">ساختار آموزشی</h2>
            <Button size="sm" variant="ghost" icon={<Plus size={16} />} onClick={() => addItem('grade')}>
              پایه جدید
            </Button>
          </div>
          <div className="p-2 max-h-[600px] overflow-y-auto">
            {tree.length === 0 ? (
              <p className="text-sm text-slate-500 p-4 text-center">پایه‌ای ثبت نشده — «پایه جدید» بزنید.</p>
            ) : (
              tree.filter((n) => n.type === 'grade').map(renderGrade)
            )}
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            {selectedSubject ? (
              <>
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                      <FileText size={24} />
                    </div>
                    <div>
                      <h2 className="font-bold text-lg text-slate-800">{selectedSubject.title}</h2>
                      <p className="text-sm text-slate-500">فصل‌ها و سرفصل‌ها</p>
                    </div>
                  </div>
                  <Button icon={<Plus size={18} />} onClick={() => addItem('chapter', selectedSubject.id, selectedSubject.gradeKey)}>
                    فصل جدید
                  </Button>
                </div>
                <div className="space-y-3">
                  {selectedSubject.children.filter((c) => c.type === 'chapter').length === 0 ? (
                    <p className="text-sm text-slate-500">فصلی تعریف نشده است.</p>
                  ) : (
                    selectedSubject.children
                      .filter((c) => c.type === 'chapter')
                      .map((chapter) => (
                        <div key={chapter.id} className="border border-slate-200 rounded-xl p-4 flex justify-between items-center bg-white">
                          <h3 className="font-bold text-slate-800">{chapter.title}</h3>
                          <button type="button" className="text-slate-400 hover:text-red-600" onClick={() => removeItem(chapter.id)}>
                            <Trash2 size={18} />
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </>
            ) : (
              <p className="text-slate-500 text-sm py-8 text-center">یک درس از ساختار سمت راست انتخاب کنید.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
