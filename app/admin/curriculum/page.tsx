'use client';

import React, { useState } from 'react';
import { Card, Button, Badge } from '@/components/UIComponents';
import { Folder, FileText, Plus, Upload, Trash2, ChevronDown, ChevronLeft } from 'lucide-react';
import { trackAction } from '@/lib/actionEvents';

export default function CurriculumPage() {
  const [expandedGrade, setExpandedGrade] = useState<string | null>('10');
  const [apiItems, setApiItems] = useState<any[]>([]);

  React.useEffect(() => {
    fetch('/api/admin/curriculum').then((r) => r.json()).then((d) => setApiItems(d.items || [])).catch(() => {});
  }, []);

  const addItem = async (type: 'grade' | 'subject' | 'chapter', parentId?: string, gradeKey?: string) => {
    const title = window.prompt(type === 'grade' ? 'نام پایه جدید' : type === 'subject' ? 'نام درس جدید' : 'نام فصل جدید');
    if (!title) return;
    const res = await fetch('/api/admin/curriculum', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, title, parentId, gradeKey }),
    });
    if (!res.ok) return;
    await trackAction('curriculum.add_item', 'success', 'admin/curriculum', { type });
    const refresh = await fetch('/api/admin/curriculum').then((r) => r.json());
    setApiItems(refresh.items || []);
  };

  const grades = [
    { 
      id: '10', 
      title: 'پایه دهم', 
      subjects: [
        { id: 'math10', title: 'ریاضیات (۱)', chapters: 5 },
        { id: 'phys10', title: 'فیزیک (۱)', chapters: 4 },
        { id: 'chem10', title: 'شیمی (۱)', chapters: 3 }
      ]
    },
    { id: '11', title: 'پایه یازدهم', subjects: [] },
    { id: '12', title: 'پایه دوازدهم', subjects: [] },
    { id: 'konkor', title: 'کنکور', subjects: [] },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">مدیریت محتوا و دروس</h1>
        <p className="text-slate-500 mt-1">ساختار درختی دروس و مباحث</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sidebar Tree View */}
        <Card className="lg:col-span-1" noPadding>
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
            <h2 className="font-bold text-slate-700">ساختار آموزشی</h2>
            <Button size="sm" variant="ghost" icon={<Plus size={16} />} onClick={() => addItem('grade')}>پایه جدید</Button>
          </div>
          <div className="p-2 max-h-[600px] overflow-y-auto">
            {grades.map(grade => (
              <div key={grade.id} className="mb-2">
                <div 
                  onClick={() => setExpandedGrade(expandedGrade === grade.id ? null : grade.id)}
                  className={`
                    flex items-center justify-between p-3 rounded-lg cursor-pointer transition-colors
                    ${expandedGrade === grade.id ? 'bg-primary/5 text-primary' : 'hover:bg-slate-50 text-slate-700'}
                  `}
                >
                  <div className="flex items-center gap-2 font-medium">
                    <Folder size={18} className={expandedGrade === grade.id ? 'fill-primary' : 'fill-slate-300'} />
                    {grade.title}
                  </div>
                  {expandedGrade === grade.id ? <ChevronDown size={16} /> : <ChevronLeft size={16} />}
                </div>
                
                {expandedGrade === grade.id && (
                  <div className="mr-6 mt-1 space-y-1 border-r-2 border-slate-100 pr-2">
                     {grade.subjects.length > 0 ? grade.subjects.map(sub => (
                       <div key={sub.id} className="flex items-center justify-between p-2 rounded hover:bg-slate-50 cursor-pointer group text-sm">
                          <span className="text-slate-600">{sub.title}</span>
                          <Badge variant="neutral">{sub.chapters} فصل</Badge>
                       </div>
                     )) : (
                       <p className="text-xs text-slate-400 py-2 pr-2">درسی تعریف نشده است.</p>
                     )}
                     <Button size="sm" variant="ghost" className="w-full justify-start text-xs text-primary" icon={<Plus size={14}/>} onClick={() => addItem('subject', grade.id, grade.id)}>
                       افزودن درس
                     </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <div className="flex justify-between items-center mb-6">
               <div className="flex items-center gap-3">
                 <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                   <FileText size={24}/>
                 </div>
                 <div>
                   <h2 className="font-bold text-lg text-slate-800">ریاضیات (۱) - دهم تجربی</h2>
                   <p className="text-sm text-slate-500">مدیریت فصل‌ها و سرفصل‌های آموزشی</p>
                 </div>
               </div>
               <Button icon={<Plus size={18}/>} onClick={() => addItem('chapter', undefined, expandedGrade || undefined)}>فصل جدید</Button>
            </div>

            <div className="space-y-4">
              {apiItems.filter((item) => item.type === 'chapter').map((chapter) => (
                <div key={chapter.id} className="border border-slate-200 rounded-xl p-4 hover:border-blue-300 transition-colors bg-white">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-slate-800">{chapter.title}</h3>
                    <Badge variant="neutral">API</Badge>
                  </div>
                </div>
              ))}
               {/* Chapter Item */}
               {[1, 2, 3].map(i => (
                 <div key={i} className="border border-slate-200 rounded-xl p-4 hover:border-blue-300 transition-colors bg-white">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-bold text-slate-800">فصل {i}: مجموعه‌، الگو و دنباله</h3>
                        <p className="text-xs text-slate-500 mt-1">۱۴ زیرمبحث • ضریب سختی: متوسط</p>
                      </div>
                      <div className="flex gap-2">
                         <button className="text-slate-400 hover:text-blue-600"><Upload size={18}/></button>
                         <button className="text-slate-400 hover:text-red-600"><Trash2 size={18}/></button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                       <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded">دنباله‌های حسابی</span>
                       <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded">دنباله‌های هندسی</span>
                       <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded border border-dashed border-slate-300 cursor-pointer hover:bg-white">+ افزودن</span>
                    </div>
                 </div>
               ))}
            </div>
          </Card>
          
          {/* Import Area */}
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer">
             <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm">
               <Upload className="text-slate-400" size={24} />
             </div>
             <p className="font-medium text-slate-700">بارگذاری سوالات از اکسل</p>
             <p className="text-sm text-slate-500 mt-1">فایل را اینجا رها کنید یا کلیک کنید</p>
          </div>
        </div>
      </div>
    </div>
  );
}

