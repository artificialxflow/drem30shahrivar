import { z } from 'zod';

export const phoneSchema = z
  .string()
  .transform((value) => value.replace(/\D/g, ''))
  .transform((value) => (value.startsWith('9') && value.length === 10 ? `0${value}` : value))
  .refine((value) => /^09\d{9}$/.test(value), 'شماره موبایل معتبر نیست');

export const classCreateSchema = z.object({
  name: z.string().min(1, 'نام کلاس الزامی است').max(255),
  subject: z.string().min(1, 'موضوع کلاس الزامی است').max(100),
  date: z.string().min(1, 'تاریخ الزامی است').max(20),
  time: z.string().min(1, 'زمان الزامی است').max(10),
  roomName: z.string().min(1, 'نام اتاق الزامی است').max(255),
  maxParticipants: z.number().int().min(1).max(200).default(30),
  enableRecording: z.boolean().default(true),
  duration: z.number().int().positive().max(24 * 60).nullable().optional(),
});

export const createUserSchema = z.object({
  phone: phoneSchema,
  name: z.string().max(255).trim().optional().nullable(),
  role: z.enum(['admin', 'student', 'parent']).default('student'),
});

export const instagramExportSchema = z.object({
  format: z.enum(['reels', 'story', 'feed']).default('reels'),
  framing: z.enum(['blur-fill', 'letterbox', 'center-crop', 'main-only', 'stack']).default('stack'),
  quality: z.enum(['fast', 'high']).default('fast'),
  startSec: z.number().min(0).optional(),
  endSec: z.number().positive().optional(),
});
