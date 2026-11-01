import { NextRequest, NextResponse } from 'next/server';
import { getUserFromJWT } from '@/lib/auth';
import {
  getAiSettingsPublicView,
  saveAiSettingsToDb,
  type AiSettingsData,
} from '@/lib/ai/settings';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }
  const settings = await getAiSettingsPublicView();
  return NextResponse.json({ success: true, settings });
}

export async function PATCH(request: NextRequest) {
  const user = await getUserFromJWT(request);
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 403 });
  }

  const body = await request.json();
  const patch: Partial<AiSettingsData> = {};

  if (body.defaultProvider === 'google' || body.defaultProvider === 'gapgpt') {
    patch.defaultProvider = body.defaultProvider;
  }
  if (typeof body.aiEnabled === 'boolean') patch.aiEnabled = body.aiEnabled;
  if (typeof body.ragEnabled === 'boolean') patch.ragEnabled = body.ragEnabled;
  if (typeof body.gapgptBaseUrl === 'string') patch.gapgptBaseUrl = body.gapgptBaseUrl.trim();
  if (typeof body.gapgptChatModel === 'string') patch.gapgptChatModel = body.gapgptChatModel.trim();
  if (typeof body.gapgptEmbeddingModel === 'string') {
    patch.gapgptEmbeddingModel = body.gapgptEmbeddingModel.trim();
  }
  if (typeof body.googleChatModel === 'string') patch.googleChatModel = body.googleChatModel.trim();
  if (typeof body.gapgptApiKey === 'string') patch.gapgptApiKey = body.gapgptApiKey.trim();
  if (body.clearGapGptKey === true) patch.gapgptApiKey = '';
  if (typeof body.googleApiKey === 'string') patch.googleApiKey = body.googleApiKey.trim();
  if (body.clearGoogleKey === true) patch.googleApiKey = '';

  await saveAiSettingsToDb(patch, user.id);

  await prisma.adminAuditLog.create({
    data: {
      actorId: user.id,
      action: 'ai_settings.update',
      entityType: 'app_settings',
      entityId: 'ai_settings_v1',
      payload: { fields: Object.keys(patch) },
    },
  });

  const settings = await getAiSettingsPublicView();
  return NextResponse.json({ success: true, settings });
}
