import { NextRequest, NextResponse } from 'next/server';
import { getUserFromJWT } from '@/lib/auth';
import { loadCurriculumOptions } from '@/lib/packs/curriculumLookup';
import { buildPackImportTemplate } from '@/lib/packs/excel';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const { grades, subjectsByGradeTitle } = await loadCurriculumOptions();
  const buffer = buildPackImportTemplate(grades, subjectsByGradeTitle);

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="packs-import-template.xlsx"',
    },
  });
}
