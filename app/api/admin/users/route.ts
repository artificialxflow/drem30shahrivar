import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getUserFromJWT } from '@/lib/auth';
import { createUserSchema } from '@/lib/api/validators';

export async function GET(request: NextRequest) {
  try {
    // بررسی احراز هویت
    const user = await getUserFromJWT(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز' },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const role = searchParams.get('role');
    const search = searchParams.get('search');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    // ساخت query
    const where: any = {};
    if (role) {
      where.role = role;
    }
    if (search) {
      where.OR = [
        { phone: { contains: search } },
        { name: { contains: search } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          phone: true,
          name: true,
          role: true,
          major: true,
          gradeKey: true,
          isVerified: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { error: 'خطا در دریافت کاربران' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromJWT(request);
    if (!user || user.role !== 'admin') {
      return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'ورودی نامعتبر است', details: parsed.error.flatten() }, { status: 400 });
    }
    const { phone: normalizedPhone, name, role } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { phone: normalizedPhone },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'این شماره قبلاً ثبت شده است' },
        { status: 400 }
      );
    }

    const userKind =
      body.userKind && typeof body.userKind === 'string' ? String(body.userKind) : 'student';

    const newUser = await prisma.user.create({
      data: {
        phone: normalizedPhone,
        name: name && typeof name === 'string' ? name.trim() || null : null,
        role,
        userKind,
        major: body.major ? String(body.major) : null,
        gradeKey: body.gradeKey ? String(body.gradeKey) : null,
        isVerified: true,
      },
      select: {
        id: true,
        phone: true,
        name: true,
        role: true,
        isVerified: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      user: {
        ...newUser,
        lastLoginAt: newUser.lastLoginAt?.toISOString() ?? null,
        createdAt: newUser.createdAt.toISOString(),
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json(
      { error: 'خطا در ایجاد کاربر' },
      { status: 500 }
    );
  }
}

