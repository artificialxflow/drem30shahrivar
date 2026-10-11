'use client';

import React, { useCallback, useState } from 'react';
import { Card, Button, Badge, Input } from '@/components/UIComponents';
import { Folder, FileText, Plus, Trash2, ChevronDown, ChevronLeft, Check, X } from 'lucide-react';
import { trackAction } from '@/lib/actionEvents';
import type { CurriculumTreeNode } from '@/lib/curriculum/buildTree';

export default function CurriculumPage() {
  const [tree, setTree] = useState<CurriculumTreeNode[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [showNewGrade, setShowNewGrade] = useState(false);
  const [newGradeTitle, setNewGradeTitle] = useState('');
  const [newSubjectGradeId, setNewSubjectGradeId] = useState<string | null>(null);
  const [newSubjectTitle, setNewSubjectTitle] = useState('');
  const [newChapterTitle, setNewChapterTitle] = useState('');
  const [showNewChapter, setShowNewChapter] = useState(false);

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

  const submitItem = async (
    type: 'grade' | 'subject' | 'chapter',
    title: string,
    parentId?: string,
    gradeKey?: string | null,
  ) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const res = await fetch('/api/admin/curriculum', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, title: trimmed, parentId, gradeKey }),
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
    const addingSubject = newSubjectGradeId === grade.id;

    return (
      <div key={grade.id} className="mb-2">
        <div
          className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
            isOpen ? 'bg-primary/5 text-primary' : 'hover:bg-slate-50 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2 font-medium flex-1 cursor-pointer" onClick={() => toggle(grade.id)}>
            <Folder size={18} className={isOpen ? 'fill-primary' : 'fill-slate-300'} />
            {grade.title}
            {isOpen ? <ChevronDown size={16} /> : <ChevronLeft size={16} />}
          </div>
          <button type="button" className="text-slate-400 hover:text-red-600 p-1" onClick={() => removeItem(grade.id)} aria-label="حذف پایه">
            <Trash2 size={16} />
          </button>
        </div>
        {isOpen && (
          <div className="mr-6 mt-1 space-y-1 border-r-2 border-slate-100 pr-2">
            {subjects.map((sub) => (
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
            ))}
            {addingSubject ? (
              <div className="flex gap-1 p-2" onClick={(e) => e.stopPropagation()}>
                <Input
                  className="text-xs h-8"
                  placeholder="نام درس"
                  value={newSubjectTitle}
                  onChange={(e) => setNewSubjectTitle(e.target.value)}
                />
                <button type="button" className="text-emerald-600" onClick={async () => {
                  await submitItem('subject', newSubjectTitle, grade.id, grade.gradeKey);
                  setNewSubjectTitle('');
                  setNewSubjectGradeId(null);
                }}><Check size={16} /></button>
                <button type="button" onClick={() => { setNewSubjectGradeId(null); setNewSubjectTitle(''); }}><X size={16} /></button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                className="w-full justify-start text-xs text-primary"
                icon={<Plus size={14} />}
                onClick={() => setNewSubjectGradeId(grade.id)}
              >
                افزودن درس
              </Button>
            )}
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
          <div className="p-4 border-b border-slate-100 bg-slate-50 space-y-2">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-slate-700">ساختار آموزشی</h2>
              <Button size="sm" variant="ghost" icon={<Plus size={16} />} onClick={() => setShowNewGrade((v) => !v)}>
                پایه جدید
              </Button>
            </div>
            {showNewGrade && (
              <div className="flex gap-2">
                <Input placeholder="نام پایه" value={newGradeTitle} onChange={(e) => setNewGradeTitle(e.target.value)} />
                <Button size="sm" onClick={async () => {
                  await submitItem('grade', newGradeTitle);
                  setNewGradeTitle('');
                  setShowNewGrade(false);
                }}>ذخیره</Button>
              </div>
            )}
          </div>
          <div className="p-2 max-h-[600px] overflow-y-auto">
            {tree.length === 0 ? (
              <p className="text-sm text-slate-500 p-4 text-center">پایه‌ای ثبت نشده — فرم بالا را پر کنید.</p>
            ) : (
              tree.filter((n) => n.type === 'grade').map(renderGrade)
            )}
          </div>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            {selectedSubject ? (
              <>
                <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                      <FileText size={24} />
                    </div>
                    <div>
                      <h2 className="font-bold text-lg text-slate-800">{selectedSubject.title}</h2>
                      <p className="text-sm text-slate-500">فصل‌ها</p>
                    </div>
                  </div>
                  <Button icon={<Plus size={18} />} onClick={() => setShowNewChapter(true)}>فصل جدید</Button>
                </div>
                {showNewChapter && (
                  <div className="flex gap-2 mb-4">
                    <Input placeholder="نام فصل" value={newChapterTitle} onChange={(e) => setNewChapterTitle(e.target.value)} />
                    <Button size="sm" onClick={async () => {
                      await submitItem('chapter', newChapterTitle, selectedSubject.id, selectedSubject.gradeKey);
                      setNewChapterTitle('');
                      setShowNewChapter(false);
                    }}>افزودن</Button>
                    <Button size="sm" variant="ghost" onClick={() => setShowNewChapter(false)}>انصراف</Button>
                  </div>
                )}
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
