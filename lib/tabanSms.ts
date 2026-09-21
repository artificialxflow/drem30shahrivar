interface SendSmsParams {
  phone: string;
  message?: string;
  patternCode?: string;
  patternValues?: Record<string, string>;
}

interface TabanSmsResponse {
  success: boolean;
  messageId?: string;
  error?: string;
  errorCode?: string;
}

interface TabanApiResponse {
  data: {
    message_outbox_ids?: number[];
  } | null;
  meta: {
    status: boolean;
    message: string;
    message_code?: string;
    errors?: Record<string, string[]>;
  };
}

function formatRecipientToE164(phone: string): string {
  const digits = phone.replace(/\D/g, '');

  if (digits.startsWith('98')) return `+${digits}`;
  if (digits.startsWith('09')) return `+98${digits.slice(1)}`;
  if (digits.startsWith('9') && digits.length === 10) return `+98${digits}`;
  if (phone.startsWith('+')) return phone;

  return `+98${digits}`;
}

function formatSenderToE164(sender: string): string {
  const digits = sender.replace(/\D/g, '');

  if (digits.startsWith('98')) return `+${digits}`;
  if (digits.startsWith('0')) return `+98${digits.slice(1)}`;
  if (sender.startsWith('+')) return sender;

  return `+98${digits}`;
}

async function sendSms(params: SendSmsParams): Promise<TabanSmsResponse> {
  const baseUrl = process.env.TABANSMS_BASE_URL;
  const apiKey = process.env.TABANSMS_API_KEY;
  const senderNumber = process.env.TABANSMS_SENDER_NUMBER;

  if (!baseUrl || !apiKey || !senderNumber) {
    console.error('[TabanSMS] Production Error - Missing environment variables:', {
      hasBaseUrl: !!baseUrl,
      hasApiKey: !!apiKey,
      hasSender: !!senderNumber,
    });
    return {
      success: false,
      error: 'تنظیمات تابان اس‌ام‌اس کامل نیست. (TABANSMS_BASE_URL, TABANSMS_API_KEY, TABANSMS_SENDER_NUMBER)',
      errorCode: 'CONFIG_ERROR',
    };
  }

  let body: Record<string, any>;

  if (params.patternCode && params.patternValues) {
    const recipient = formatRecipientToE164(params.phone);
    const from = formatSenderToE164(senderNumber);

    body = {
      sending_type: 'pattern',
      from_number: from,
      code: params.patternCode,
      recipients: [recipient],
      params: params.patternValues,
    };
  } else if (params.message) {
    const recipient = params.phone;
    const from = senderNumber;

    body = {
      sending_type: 'webservice',
      from_number: from,
      message: params.message,
      params: {
        recipients: [recipient],
      },
    };
  } else {
    return {
      success: false,
      error: 'برای ارسال SMS باید message یا patternCode مشخص شود.',
      errorCode: 'INVALID_PARAMS',
    };
  }

  try {
    const endpoint = `${baseUrl}/api/send`;

    // Production logging - always log
    console.log('[TabanSMS] Production - Sending SMS request:', {
      endpoint,
      hasApiKey: !!apiKey,
      apiKeyLength: apiKey?.length,
      sendingType: body.sending_type,
      nodeEnv: process.env.NODE_ENV,
    });

    if (process.env.NODE_ENV === 'development') {
      console.log('[TabanSMS] Endpoint:', endpoint);
      console.log('[TabanSMS] Request body:', JSON.stringify(body, null, 2));
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: apiKey,
      },
      body: JSON.stringify(body),
    });

    // Production logging
    console.log('[TabanSMS] Production - Response received:', {
      status: res.status,
      statusText: res.statusText,
      ok: res.ok,
      contentType: res.headers.get('content-type'),
    });

    const contentType = res.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      const text = await res.text();
      console.error('[TabanSMS Error] Production - Non-JSON response:', {
        status: res.status,
        statusText: res.statusText,
        contentType,
        url: endpoint,
        bodyPreview: text.substring(0, 500),
      });

      return {
        success: false,
        error: `خطا در ارسال SMS: پاسخ سرور معتبر نیست (${res.status} ${res.statusText}). لطفاً تنظیمات API Key و URL را بررسی کنید.`,
        errorCode: `HTTP_${res.status}`,
      };
    }

    const data: TabanApiResponse = await res.json();

    // Production logging
    console.log('[TabanSMS] Production - Response parsed:', {
      status: res.status,
      ok: res.ok,
      metaStatus: data.meta?.status,
      metaMessage: data.meta?.message,
      hasMessageIds: !!data.data?.message_outbox_ids?.length,
      messageIds: data.data?.message_outbox_ids,
    });

    if (process.env.NODE_ENV === 'development') {
      console.log('[TabanSMS] Response:', JSON.stringify(data, null, 2));
    }

    if (res.ok && data.meta.status && data.data?.message_outbox_ids?.length) {
      console.log('[TabanSMS] Production - SMS sent successfully, messageId:', data.data.message_outbox_ids[0]);
      return {
        success: true,
        messageId: String(data.data.message_outbox_ids[0]),
      };
    }
    console.error('[TabanSMS Error] Production - API returned error:', {
      status: res.status,
      meta: data.meta,
      hasData: !!data.data,
      fullResponse: data,
    });

    return {
      success: false,
      error: data.meta.message || 'خطا در ارسال پیامک',
      errorCode: data.meta.message_code || String(res.status),
    };
  } catch (error) {
    console.error('[TabanSMS Error] Production - Network or parsing error:', {
      error: error instanceof Error ? error.message : String(error),
      errorName: error instanceof Error ? error.name : 'Unknown',
      stack: error instanceof Error ? error.stack : undefined,
    });
    return {
      success: false,
      error: error instanceof Error ? error.message : 'خطای شبکه در ارسال پیامک',
      errorCode: 'NETWORK_ERROR',
    };
  }
}

export async function sendOtpSms(phone: string, code: string): Promise<void> {
  const patternCode = process.env.TABANSMS_PATTERN_CODE;
  const patternVar = process.env.TABANSMS_PATTERN_VAR || 'OTP';

  if (!process.env.TABANSMS_BASE_URL || !process.env.TABANSMS_API_KEY || !process.env.TABANSMS_SENDER_NUMBER) {
    console.error('[TabanSMS] Production - Config incomplete. Missing environment variables.');
    console.log('[DEV] TABANSMS config is incomplete. Logging OTP instead of sending SMS.');
    console.log(`[DEV] OTP for ${phone}: ${code}`);
    return;
  }

  console.log(`[TabanSMS] Production - Sending OTP SMS to ${phone}`);

  if (process.env.NODE_ENV === 'development') {
    console.log(`[DEV] SMS would be sent via Tabansms to ${phone} with code: ${code}`);
  }

  if (patternCode) {
    const result = await sendSms({
      phone,
      patternCode,
      patternValues: { [patternVar]: code },
    });

    if (!result.success) {
      console.error('[TabanSMS] Production - Failed to send SMS:', result.error);
      throw new Error(
        result.error || 'خطا در ارسال پیامک. لطفاً اتصال اینترنت و تنظیمات Tabansms را بررسی کنید.'
      );
    }
    console.log('[TabanSMS] Production - SMS sent successfully via pattern');
  } else {
    const message = `کد ورود شما: ${code}\nاین کد تا ${process.env.OTP_EXPIRY_MINUTES || '5'} دقیقه معتبر است.`;
    const result = await sendSms({
      phone,
      message,
    });

    if (!result.success) {
      console.error('[TabanSMS] Production - Failed to send SMS:', result.error);
      throw new Error(
        result.error || 'خطا در ارسال پیامک. لطفاً اتصال اینترنت و تنظیمات Tabansms را بررسی کنید.'
      );
    }
    console.log('[TabanSMS] Production - SMS sent successfully via message');
  }
}

