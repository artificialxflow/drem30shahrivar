import prisma from '@/lib/prisma';
import { buildCurriculumTree } from '@/lib/curriculum/buildTree';

export type GradeOption = { id: string; title: string };
export type SubjectOption = { id: string; title: string; gradeTitle: string };

export async function loadCurriculumOptions(): Promise<{
  grades: GradeOption[];
  subjectsByGradeTitle: Record<string, SubjectOption[]>;
}> {
  const items = await prisma.curriculumItem.findMany({ orderBy: { createdAt: 'asc' } });
  const tree = buildCurriculumTree(items);
  const grades: GradeOption[] = [];
  const subjectsByGradeTitle: Record<string, SubjectOption[]> = {};

  for (const gradeNode of tree.filter((n) => n.type === 'grade')) {
    grades.push({ id: gradeNode.id, title: gradeNode.title });
    const subjects = gradeNode.children
      .filter((c) => c.type === 'subject')
      .map((s) => ({
        id: s.id,
        title: s.title,
        gradeTitle: gradeNode.title,
      }));
    subjectsByGradeTitle[gradeNode.title] = subjects;
  }

  return { grades, subjectsByGradeTitle };
}

/** Valid if grade+lesson titles match curriculum (exact Persian title). */
export async function isValidGradeLessonPair(grade: string, lesson: string): Promise<boolean> {
  const { subjectsByGradeTitle } = await loadCurriculumOptions();
  const subjects = subjectsByGradeTitle[grade] || [];
  return subjects.some((s) => s.title === lesson);
}
