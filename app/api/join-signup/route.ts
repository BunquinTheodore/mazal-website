import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { allow, idempotencyKey, imageExtension, isSameOrigin, MAX_BODY_BYTES, MAX_FILE_BYTES } from '@/lib/signupGuard';

export const runtime = 'nodejs';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const REASON_MIN = 1;
const REASON_MAX = 3;
const NOTIFY_EMAIL = 'gnclub.contactus@gmail.com';

/**
 * Handler for the Mazal Exclusive step of the /join funnel.
 *
 * Validates the payload server-side, rejects spam via the honeypot field,
 * and emails the submission (including the deposit-proof screenshot as a
 * real attachment) to the team via Resend. The email is the only record, so a missing RESEND_API_KEY or a failed
 * send is answered with an error.
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-real-ip') ?? 'unknown';
  if (!isSameOrigin(req.headers)) {
    console.warn('[join-signup] cross-origin request refused', { ip, origin: req.headers.get('origin') });
    return NextResponse.json({ ok: false, error: 'Invalid form submission.' }, { status: 403 });
  }
  if (Number(req.headers.get('content-length') ?? '0') > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: 'File must be 10MB or smaller.' }, { status: 413 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid form submission.' }, { status: 400 });
  }

  const honeypot = String(formData.get('mz_trap') || '').trim();
  if (honeypot) {
    console.warn('[join-signup] honeypot filled, submission dropped', { ip });
    return NextResponse.json({ ok: true });
  }

  const fullName = String(formData.get('fullName') || '').trim();
  const bingxUid = String(formData.get('bingxUid') || '').trim();
  const reasons = formData.getAll('reasons').map((v) => String(v).trim()).filter(Boolean);
  const goals = formData.getAll('goals').map((v) => String(v).trim()).filter(Boolean);
  const proof = formData.get('proof');

  const errors: Record<string, string> = {};

  if (!fullName) errors.fullName = 'Full name is required.';
  else if (fullName.length > 200) errors.fullName = 'Full name is too long.';
  if (bingxUid.length > 40) {
    errors.bingxUid = 'BingX UID is too long.';
  } else if (!bingxUid) {
    errors.bingxUid = 'BingX UID is required.';
  } else if (!/^[0-9]+$/.test(bingxUid)) {
    errors.bingxUid = 'BingX UID must contain numbers only.';
  }
  if (reasons.length < REASON_MIN || reasons.length > REASON_MAX || reasons.some((r) => r.length > 200)) {
    errors.reasons = `Choose ${REASON_MIN} to ${REASON_MAX} reasons.`;
  }
  if (goals.length < REASON_MIN || goals.length > REASON_MAX || goals.some((g) => g.length > 200)) {
    errors.goals = `Choose ${REASON_MIN} to ${REASON_MAX} goals.`;
  }

  let proofFile: File | null = null;
  if (!(proof instanceof File) || proof.size === 0) {
    errors.proof = 'Proof of your $50 deposit is required.';
  } else {
    if (!ALLOWED_TYPES.includes(proof.type)) {
      errors.proof = 'Only JPG or PNG images are accepted.';
    } else if (proof.size > MAX_FILE_BYTES) {
      errors.proof = 'File must be 10MB or smaller.';
    } else {
      proofFile = proof;
    }
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ ok: false, error: 'Validation failed.', errors }, { status: 400 });
  }

  if (!allow(ip)) {
    console.warn('[join-signup] rate limited', { ip });
    return NextResponse.json({ ok: false, error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[join-signup] RESEND_API_KEY is not set');
    return NextResponse.json(UNAVAILABLE, { status: 503 });
  }

  const proofBuffer = proofFile ? Buffer.from(await proofFile.arrayBuffer()) : null;
  const proofExt = proofBuffer ? imageExtension(proofBuffer) : null;
  if (proofBuffer && !proofExt) {
    console.warn('[join-signup] upload is not a PNG or JPEG', { ip });
    return NextResponse.json(
      { ok: false, error: 'Validation failed.', errors: { proof: 'Only JPG or PNG images are accepted.' } },
      { status: 400 },
    );
  }

  if (proofFile && proofBuffer) {
    try {
      const resend = new Resend(apiKey);
      const html = `
        <div style="font-family:Arial,sans-serif;color:#0b0f1a;font-size:15px;line-height:1.6">
          <h2 style="margin:0 0 16px">New Mazal Exclusive submission</h2>
          <p style="margin:4px 0"><strong>Name:</strong> ${escapeHtml(fullName)}</p>
          <p style="margin:4px 0"><strong>BingX UID:</strong> ${escapeHtml(bingxUid)}</p>
          <p style="margin:4px 0"><strong>Referral code:</strong> JOINMAZAL</p>
          <p style="margin:12px 0 4px"><strong>Reasons to learn trading:</strong></p>
          <ul style="margin:0 0 12px">${reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
          <p style="margin:12px 0 4px"><strong>Goals:</strong></p>
          <ul style="margin:0 0 12px">${goals.map((g) => `<li>${escapeHtml(g)}</li>`).join('')}</ul>
          <p style="margin:16px 0 0;color:#5a6b82;font-size:13px">Deposit proof screenshot attached.</p>
        </div>
      `;

      const { error } = await resend.emails.send({
        from: process.env.RESEND_FROM || 'onboarding@resend.dev',
        to: NOTIFY_EMAIL,
        subject: `New Mazal Exclusive submission - ${fullName}`,
        html,
        attachments: [
          {
            filename: `deposit-proof.${proofExt}`,
            content: proofBuffer,
          },
        ],
      }, { idempotencyKey: idempotencyKey('join-signup', { fullName, bingxUid, reasons, goals }, proofBuffer) });
      if (error) {
        console.error('[join-signup] Resend API returned an error', { name: error.name, message: error.message });
        return NextResponse.json(UNAVAILABLE, { status: 502 });
      }
    } catch (err) {
      console.error('[join-signup] Resend send failed', err instanceof Error ? err.message : err);
      return NextResponse.json(UNAVAILABLE, { status: 502 });
    }
  }

  return NextResponse.json({ ok: true, emailSent: true });
}

const UNAVAILABLE = { ok: false, error: 'We could not send your submission. Please try again.' };

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
