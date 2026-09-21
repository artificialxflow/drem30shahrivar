import { NextResponse } from 'next/server';

type PostPayload = {
  title: string;
  body: string;
  coverImage?: string;
  focusKeyword?: string;
  slug: string;
  metaTitle?: string;
  metaDescription?: string;
};

// In-memory store (placeholder - replace with DB)
const posts: PostPayload[] = [
  {
    title: 'نمونه مقاله: راهنمای برنامه‌ریزی کنکور',
    body: 'متن مقاله نمونه برای تست API.',
    coverImage: 'https://example.com/sample-cover.jpg',
    focusKeyword: 'برنامه‌ریزی کنکور',
    slug: 'sample-konkoor-guide',
    metaTitle: 'برنامه‌ریزی کنکور | drem.ir - دکتر امامی',
    metaDescription: 'راهنمای سریع برای برنامه‌ریزی کنکور.',
  },
];

export async function GET() {
  return NextResponse.json({ posts });
}

export async function POST(req: Request) {
  const payload = (await req.json()) as Partial<PostPayload>;
  const required = ['title', 'body', 'slug'];

  for (const field of required) {
    if (!payload[field as keyof PostPayload]) {
      return NextResponse.json({ error: `Missing field: ${field}` }, { status: 400 });
    }
  }

  posts.push({
    title: payload.title!,
    body: payload.body!,
    slug: payload.slug!,
    coverImage: payload.coverImage,
    focusKeyword: payload.focusKeyword,
    metaTitle: payload.metaTitle,
    metaDescription: payload.metaDescription,
  });

  return NextResponse.json({ message: 'Created', count: posts.length }, { status: 201 });
}

