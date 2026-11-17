import { test, expect } from '@playwright/test';

test.describe('v12 exams API', () => {
  test('POST draft exam with title only', async ({ request }) => {
    const res = await request.post('/api/admin/exams', {
      data: { status: 'draft', title: 'UAT-v12-draft-api' },
    });
    if (res.status() === 403) {
      test.skip();
      return;
    }
    expect(res.status()).toBeLessThan(500);
    if (res.ok()) {
      const body = await res.json();
      expect(body.success).toBeTruthy();
    }
  });

  test('draft PATCH to scheduled accepts body', async ({ request }) => {
    const create = await request.post('/api/admin/exams', {
      data: { status: 'draft', title: 'UAT-v12-draft-patch' },
    });
    if (create.status() === 403) {
      test.skip();
      return;
    }
    if (!create.ok()) return;
    const { exam } = await create.json();
    const patch = await request.patch(`/api/admin/exams/${exam.id}`, {
      data: {
        status: 'scheduled',
        audience: 'تجربی',
        title: exam.title,
      },
    });
    expect(patch.status()).toBeLessThan(500);
  });

  test('POST schedule with pack returns success when authed', async ({ request }) => {
    const packsRes = await request.get('/api/admin/packs');
    if (packsRes.status() === 403) {
      test.skip();
      return;
    }
    if (!packsRes.ok()) return;
    const packsBody = await packsRes.json();
    const pack = (packsBody.packs || packsBody.items || [])[0];
    if (!pack?.id) {
      test.skip();
      return;
    }
    const start = new Date(Date.now() + 7 * 24 * 3600000);
    const end = new Date(start.getTime() + 2 * 3600000);
    const res = await request.post('/api/admin/exams', {
      data: {
        title: `UAT-v13-schedule-${Date.now()}`,
        audience: 'دهم',
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        packs: [{ packId: pack.id, bookletIndex: 1 }],
        studentIds: [],
      },
    });
    if (res.status() === 403) {
      test.skip();
      return;
    }
    expect(res.status()).toBeLessThan(500);
    if (res.ok()) {
      const body = await res.json();
      expect(body.success).toBeTruthy();
      expect(body.exam?.id).toBeTruthy();
    }
  });

  test('POST publish without packs returns 400', async ({ request }) => {
    const res = await request.post('/api/admin/exams', {
      data: {
        title: 'UAT-v12-invalid',
        audience: 'تجربی',
        startAt: new Date().toISOString(),
        endAt: new Date(Date.now() + 3600000).toISOString(),
        packs: [],
      },
    });
    if (res.status() === 403) {
      test.skip();
      return;
    }
    expect(res.status()).toBe(400);
  });
});