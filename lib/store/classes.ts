import PersianDate from 'persian-date';

export type ClassStatus = 'scheduled' | 'ongoing' | 'finished';

export interface OnlineClass {
  id: string;
  name: string;
  subject: string;
  date: string;
  time: string;
  maxParticipants: number;
  currentParticipants: number;
  status: ClassStatus;
  roomName: string;
  roomUrl?: string;
  enableRecording: boolean;
  createdAt: string;
  startTime?: string; // ISO string when class started
  endTime?: string; // ISO string when class ended
  duration?: number; // Duration in minutes
}

export interface ClassProgress {
  timeProgress: number; // 0-100 based on elapsed time
  attendanceProgress: number; // 0-100 based on participants
  overallProgress: number; // Combined progress
  timeRemaining?: string; // HH:MM:SS format
  timeElapsed?: string; // HH:MM:SS format
}

// Helper function to get current Persian date
function getCurrentPersianDate(): string {
  const now = new PersianDate();
  const year = now.year();
  const month = String(now.month()).padStart(2, '0');
  const day = String(now.date()).padStart(2, '0');
  return `${year}/${month}/${day}`;
}

// Helper function to get current time + 1 hour
function getCurrentTimePlusOneHour(): string {
  const now = new Date();
  now.setHours(now.getHours() + 1);
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

// Mock data store
const classes: OnlineClass[] = [
  {
    id: '1',
    name: 'ریاضی دهم - فصل ۳',
    subject: 'ریاضی',
    date: '۱۴۰۳/۰۹/۲۵',
    time: '۱۰:۰۰',
    maxParticipants: 30,
    currentParticipants: 15,
    status: 'ongoing',
    roomName: 'math-10-ch3',
    enableRecording: true,
    createdAt: new Date().toISOString(),
    startTime: new Date(Date.now() - 30 * 60000).toISOString(), // Started 30 minutes ago
    duration: 90, // 90 minutes
  },
  {
    id: '2',
    name: 'فیزیک یازدهم - نوسان',
    subject: 'فیزیک',
    date: '۱۴۰۳/۰۹/۲۶',
    time: '۱۴:۰۰',
    maxParticipants: 25,
    currentParticipants: 0,
    status: 'scheduled',
    roomName: 'physics-11-oscillation',
    enableRecording: true,
    createdAt: new Date().toISOString(),
    duration: 90,
  },
  {
    id: '3',
    name: 'شیمی دوازدهم - اسید و باز',
    subject: 'شیمی',
    date: '۱۴۰۳/۰۹/۲۰',
    time: '۱۶:۰۰',
    maxParticipants: 20,
    currentParticipants: 18,
    status: 'finished',
    roomName: 'chemistry-12-acid-base',
    enableRecording: true,
    createdAt: new Date().toISOString(),
    startTime: new Date(Date.now() - 2 * 24 * 60 * 60000).toISOString(), // Started 2 days ago
    endTime: new Date(Date.now() - 2 * 24 * 60 * 60000 + 90 * 60000).toISOString(), // Ended 90 minutes later
    duration: 90,
  },
];

export const classStore = {
  getAll: (): OnlineClass[] => {
    return [...classes];
  },

  getById: (id: string): OnlineClass | undefined => {
    return classes.find((c) => c.id === id);
  },

  create: (classData: Partial<Omit<OnlineClass, 'id' | 'createdAt' | 'currentParticipants'>> & { roomName: string; roomUrl?: string }): OnlineClass => {
    // Auto-generate missing fields with defaults
    const newClass: OnlineClass = {
      name: classData.name || 'کلاس تست',
      subject: classData.subject || 'عمومی',
      date: classData.date || getCurrentPersianDate(),
      time: classData.time || getCurrentTimePlusOneHour(),
      maxParticipants: classData.maxParticipants || 30,
      status: classData.status || 'scheduled',
      roomName: classData.roomName,
      roomUrl: classData.roomUrl,
      enableRecording: classData.enableRecording !== undefined ? classData.enableRecording : true,
      id: Date.now().toString(),
      currentParticipants: 0,
      createdAt: new Date().toISOString(),
    };
    classes.push(newClass);
    return newClass;
  },

  update: (id: string, updates: Partial<OnlineClass>): OnlineClass | null => {
    const index = classes.findIndex((c) => c.id === id);
    if (index === -1) return null;
    classes[index] = { ...classes[index], ...updates };
    return classes[index];
  },

  delete: (id: string): boolean => {
    const index = classes.findIndex((c) => c.id === id);
    if (index === -1) return false;
    classes.splice(index, 1);
    return true;
  },

  search: (query: string): OnlineClass[] => {
    const lowerQuery = query.toLowerCase();
    return classes.filter(
      (c) =>
        c.name.toLowerCase().includes(lowerQuery) ||
        c.subject.toLowerCase().includes(lowerQuery)
    );
  },

  filter: (filters: {
    status?: ClassStatus;
    subject?: string;
    dateFrom?: string;
    dateTo?: string;
  }): OnlineClass[] => {
    return classes.filter((c) => {
      if (filters.status && c.status !== filters.status) return false;
      if (filters.subject && c.subject !== filters.subject) return false;
      // می‌توان فیلتر تاریخ را هم اضافه کرد
      return true;
    });
  },

  // Calculate class progress
  getProgress: (classItem: OnlineClass): ClassProgress => {
    const defaultDuration = 90; // 90 minutes default
    const duration = classItem.duration || defaultDuration;
    
    // Calculate time-based progress
    let timeProgress = 0;
    let timeRemaining: string | undefined;
    let timeElapsed: string | undefined;

    if (classItem.status === 'ongoing' && classItem.startTime) {
      const start = new Date(classItem.startTime);
      const now = new Date();
      const elapsedMs = now.getTime() - start.getTime();
      const elapsedMinutes = Math.floor(elapsedMs / 60000);
      timeProgress = Math.min(100, Math.round((elapsedMinutes / duration) * 100));
      
      const remainingMinutes = Math.max(0, duration - elapsedMinutes);
      const hours = Math.floor(remainingMinutes / 60);
      const mins = remainingMinutes % 60;
      const secs = Math.floor((elapsedMs % 60000) / 1000);
      timeRemaining = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      
      const elapsedHours = Math.floor(elapsedMinutes / 60);
      const elapsedMins = elapsedMinutes % 60;
      timeElapsed = `${String(elapsedHours).padStart(2, '0')}:${String(elapsedMins).padStart(2, '0')}:00`;
    } else if (classItem.status === 'finished') {
      timeProgress = 100;
      timeElapsed = `${String(Math.floor(duration / 60)).padStart(2, '0')}:${String(duration % 60).padStart(2, '0')}:00`;
    }

    // Calculate attendance-based progress
    const attendanceProgress = classItem.maxParticipants > 0
      ? Math.round((classItem.currentParticipants / classItem.maxParticipants) * 100)
      : 0;

    // Combined progress (weighted: 70% time, 30% attendance)
    const overallProgress = Math.round(
      timeProgress * 0.7 + attendanceProgress * 0.3
    );

    return {
      timeProgress,
      attendanceProgress,
      overallProgress,
      timeRemaining,
      timeElapsed,
    };
  },

  // Get formatted time info
  getTimeInfo: (classItem: OnlineClass): { total: string; remaining?: string; elapsed?: string } => {
    const defaultDuration = 90;
    const duration = classItem.duration || defaultDuration;
    const hours = Math.floor(duration / 60);
    const mins = duration % 60;
    const total = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00`;
    
    const progress = classStore.getProgress(classItem);
    
    return {
      total,
      remaining: progress.timeRemaining,
      elapsed: progress.timeElapsed,
    };
  },
};

