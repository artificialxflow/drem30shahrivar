import { StudentProgress, SubjectProgress, TopicProgress, ProgressStatus, ProgressStats } from '@/types';

/** @deprecated فقط برای دمو/dev — پنل ادمین از `/api/admin/progress` استفاده می‌کند. */
// Mock data برای پیشرفت دانش‌آموزان
const studentProgress: StudentProgress[] = [
  {
    studentId: '1',
    studentName: 'آرمان ایازیان',
    grade: '۱۰',
    overallProgress: 68,
    averageScore: 16.5,
    completedTopics: 24,
    totalTopics: 45,
    inProgressTopics: 12,
    pendingTopics: 7,
    needsPracticeTopics: 2,
    subjects: [
      {
        subject: 'ریاضی',
        grade: '۱۰',
        overallProgress: 75,
        averageScore: 17.5,
        completedTopics: 8,
        totalTopics: 12,
        topics: [
          {
            id: 'm1',
            title: 'فصل ۱: مجموعه‌ها',
            subject: 'ریاضی',
            grade: '۱۰',
            status: 'done',
            progress: 100,
            startDate: '۱۴۰۳/۰۷/۰۱',
            endDate: '۱۴۰۳/۰۷/۱۵',
            completedDate: '۱۴۰۳/۰۷/۱۴',
            score: 18,
            testsCount: 10,
            completedTests: 10,
          },
          {
            id: 'm2',
            title: 'فصل ۲: تابع',
            subject: 'ریاضی',
            grade: '۱۰',
            status: 'done',
            progress: 100,
            startDate: '۱۴۰۳/۰۷/۱۶',
            endDate: '۱۴۰۳/۰۸/۰۱',
            completedDate: '۱۴۰۳/۰۷/۳۰',
            score: 17,
            testsCount: 12,
            completedTests: 12,
          },
          {
            id: 'm3',
            title: 'فصل ۳: دنباله‌ها',
            subject: 'ریاضی',
            grade: '۱۰',
            status: 'in-progress',
            progress: 65,
            startDate: '۱۴۰۳/۰۸/۰۲',
            endDate: '۱۴۰۳/۰۸/۲۰',
            testsCount: 15,
            completedTests: 10,
          },
          {
            id: 'm4',
            title: 'فصل ۴: مثلثات',
            subject: 'ریاضی',
            grade: '۱۰',
            status: 'pending',
            progress: 0,
            startDate: '۱۴۰۳/۰۸/۲۱',
            endDate: '۱۴۰۳/۰۹/۱۰',
            testsCount: 18,
            completedTests: 0,
          },
        ],
      },
      {
        subject: 'فیزیک',
        grade: '۱۰',
        overallProgress: 60,
        averageScore: 15.5,
        completedTopics: 6,
        totalTopics: 10,
        topics: [
          {
            id: 'p1',
            title: 'فصل ۱: حرکت',
            subject: 'فیزیک',
            grade: '۱۰',
            status: 'done',
            progress: 100,
            startDate: '۱۴۰۳/۰۷/۰۵',
            endDate: '۱۴۰۳/۰۷/۲۰',
            completedDate: '۱۴۰۳/۰۷/۱۸',
            score: 16,
            testsCount: 8,
            completedTests: 8,
          },
          {
            id: 'p2',
            title: 'فصل ۲: دینامیک',
            subject: 'فیزیک',
            grade: '۱۰',
            status: 'in-progress',
            progress: 45,
            startDate: '۱۴۰۳/۰۷/۲۱',
            endDate: '۱۴۰۳/۰۸/۱۰',
            testsCount: 10,
            completedTests: 4,
          },
          {
            id: 'p3',
            title: 'فصل ۳: کار و انرژی',
            subject: 'فیزیک',
            grade: '۱۰',
            status: 'needs-practice',
            progress: 30,
            startDate: '۱۴۰۳/۰۸/۱۱',
            endDate: '۱۴۰۳/۰۸/۲۵',
            score: 12,
            testsCount: 12,
            completedTests: 3,
          },
        ],
      },
      {
        subject: 'شیمی',
        grade: '۱۰',
        overallProgress: 70,
        averageScore: 17,
        completedTopics: 7,
        totalTopics: 10,
        topics: [
          {
            id: 'c1',
            title: 'فصل ۱: کیهان زادگاه الفبای هستی',
            subject: 'شیمی',
            grade: '۱۰',
            status: 'done',
            progress: 100,
            startDate: '۱۴۰۳/۰۷/۰۳',
            endDate: '۱۴۰۳/۰۷/۱۸',
            completedDate: '۱۴۰۳/۰۷/۱۶',
            score: 18,
            testsCount: 9,
            completedTests: 9,
          },
          {
            id: 'c2',
            title: 'فصل ۲: ردپای گازها در زندگی',
            subject: 'شیمی',
            grade: '۱۰',
            status: 'in-progress',
            progress: 55,
            startDate: '۱۴۰۳/۰۷/۱۹',
            endDate: '۱۴۰۳/۰۸/۰۵',
            testsCount: 11,
            completedTests: 6,
          },
        ],
      },
      {
        subject: 'زیست‌شناسی',
        grade: '۱۰',
        overallProgress: 65,
        averageScore: 16,
        completedTopics: 3,
        totalTopics: 8,
        topics: [
          {
            id: 'b1',
            title: 'فصل ۱: زیست‌شناسی و روش علمی',
            subject: 'زیست‌شناسی',
            grade: '۱۰',
            status: 'done',
            progress: 100,
            startDate: '۱۴۰۳/۰۷/۰۲',
            endDate: '۱۴۰۳/۰۷/۱۲',
            completedDate: '۱۴۰۳/۰۷/۱۰',
            score: 17,
            testsCount: 7,
            completedTests: 7,
          },
          {
            id: 'b2',
            title: 'فصل ۲: گوارش و جذب مواد',
            subject: 'زیست‌شناسی',
            grade: '۱۰',
            status: 'in-progress',
            progress: 40,
            startDate: '۱۴۰۳/۰۷/۱۳',
            endDate: '۱۴۰۳/۰۷/۳۰',
            testsCount: 9,
            completedTests: 3,
          },
        ],
      },
      {
        subject: 'ادبیات',
        grade: '۱۰',
        overallProgress: 55,
        averageScore: 14.5,
        completedTopics: 0,
        totalTopics: 5,
        topics: [
          {
            id: 'l1',
            title: 'آرایه‌های ادبی',
            subject: 'ادبیات',
            grade: '۱۰',
            status: 'in-progress',
            progress: 50,
            startDate: '۱۴۰۳/۰۷/۱۰',
            endDate: '۱۴۰۳/۰۸/۰۵',
            testsCount: 6,
            completedTests: 3,
          },
        ],
      },
      {
        subject: 'زبان انگلیسی',
        grade: '۱۰',
        overallProgress: 58,
        averageScore: 15,
        completedTopics: 0,
        totalTopics: 4,
        topics: [
          {
            id: 'e1',
            title: 'Grammar: Tenses',
            subject: 'زبان انگلیسی',
            grade: '۱۰',
            status: 'in-progress',
            progress: 60,
            startDate: '۱۴۰۳/۰۷/۰۸',
            endDate: '۱۴۰۳/۰۸/۰۱',
            testsCount: 8,
            completedTests: 5,
          },
        ],
      },
    ],
  },
  {
    studentId: '2',
    studentName: 'آمیتیس عبادی',
    grade: '۱۰',
    overallProgress: 72,
    averageScore: 17.2,
    completedTopics: 28,
    totalTopics: 45,
    inProgressTopics: 10,
    pendingTopics: 5,
    needsPracticeTopics: 2,
    subjects: [
      {
        subject: 'ریاضی',
        grade: '۱۰',
        overallProgress: 80,
        averageScore: 18,
        completedTopics: 9,
        totalTopics: 12,
        topics: [],
      },
      {
        subject: 'فیزیک',
        grade: '۱۰',
        overallProgress: 70,
        averageScore: 17,
        completedTopics: 7,
        totalTopics: 10,
        topics: [],
      },
    ],
  },
];

export const progressStore = {
  // دریافت پیشرفت یک دانش‌آموز
  getByStudentId: (studentId: string): StudentProgress | undefined => {
    return studentProgress.find((p) => p.studentId === studentId);
  },

  // دریافت همه پیشرفت‌ها
  getAll: (): StudentProgress[] => {
    return [...studentProgress];
  },

  // محاسبه آمار کلی پیشرفت
  getStats: (studentId: string): ProgressStats => {
    const progress = progressStore.getByStudentId(studentId);
    if (!progress) {
      return { completed: 0, inProgress: 0, pending: 0, needsPractice: 0, total: 0 };
    }
    return {
      completed: progress.completedTopics,
      inProgress: progress.inProgressTopics,
      pending: progress.pendingTopics,
      needsPractice: progress.needsPracticeTopics,
      total: progress.totalTopics,
    };
  },

  // محاسبه درصد پیشرفت کلی
  calculateOverallProgress: (studentId: string): number => {
    const progress = progressStore.getByStudentId(studentId);
    if (!progress) return 0;
    return progress.overallProgress;
  },

  // محاسبه پیشرفت در یک درس خاص
  getSubjectProgress: (studentId: string, subject: string): SubjectProgress | undefined => {
    const progress = progressStore.getByStudentId(studentId);
    if (!progress) return undefined;
    return progress.subjects.find((s) => s.subject === subject);
  },

  // فیلتر بر اساس درس
  filterBySubject: (studentId: string, subject: string): TopicProgress[] => {
    const progress = progressStore.getByStudentId(studentId);
    if (!progress) return [];
    const subjectData = progress.subjects.find((s) => s.subject === subject);
    return subjectData?.topics || [];
  },

  // فیلتر بر اساس وضعیت
  filterByStatus: (studentId: string, status: ProgressStatus): TopicProgress[] => {
    const progress = progressStore.getByStudentId(studentId);
    if (!progress) return [];
    const allTopics: TopicProgress[] = [];
    progress.subjects.forEach((subject) => {
      allTopics.push(...subject.topics.filter((t) => t.status === status));
    });
    return allTopics;
  },

  // فیلتر بر اساس پایه
  filterByGrade: (grade: string): StudentProgress[] => {
    return studentProgress.filter((p) => p.grade === grade);
  },

  // جستجو در دانش‌آموزان
  search: (query: string): StudentProgress[] => {
    const lowerQuery = query.toLowerCase();
    return studentProgress.filter(
      (p) =>
        p.studentName.toLowerCase().includes(lowerQuery) ||
        p.grade.includes(query)
    );
  },

  // دریافت داده برای Radar Chart
  getRadarData: (studentId: string): { subject: string; student: number; average: number }[] => {
    const progress = progressStore.getByStudentId(studentId);
    if (!progress) return [];
    
    return progress.subjects.map((subject) => ({
      subject: subject.subject,
      student: subject.averageScore,
      average: 15.5, // میانگین کلاس (mock)
    }));
  },
};

