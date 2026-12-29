import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { EMAIL } from '@/lib/mazalSignup';
import { allow, errorName, idempotencyKey, imageExtension, isSameOrigin, manyLines, MAX_FILE_BYTES, oneLine, readForm } from '@/lib/signupGuard';

export const runtime = 'nodejs';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const NOTIFY_EMAIL = 'gnclub.contactus@gmail.com';

const WORKSHOP_LABELS: Record<string, string> = {
  beginner: 'Beginner workshop (/workshop)',
  live: 'Live workshop (/live)',
  jumpstart: 'Beginner Trading Jumpstart (/jumpstart)',
};

/**
 * Handler for the workshop sign-up form, shared by /workshop (beginner) and
 * /live via the `workshopType` field.
 *
 * Validates the payload server-side, rejects spam via the honeypot field,
 * and emails the submission (including the deposit-proof screenshot as a
 * real attachment) to the team via Resend, mirroring the pattern already
 * used by app/api/join-signup/route.ts. There is still no durable
 * database/storage backend in this repo (see PLAN.md "open items"), so the
 * proof screenshot is delivered as an email attachment rather than a stored
 * link -- it stays under the 10MB cap enforced below, well within Resend's
 * attachment limits. The email is the only record, so a missing RESEND_API_KEY
 * or a failed send is answered with an error.
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-real-ip') ?? 'unknown';
  if (!isSameOrigin(req.headers)) {
    console.warn('[workshop-signup] cross-origin request refused');
    return NextResponse.json({ ok: false, error: 'Invalid form submission.' }, { status: 403 });
  }

  let formData: FormData | null;
  try {
    formData = await readForm(req);
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid form submission.' }, { status: 400 });
  }
  if (!formData) {
    return NextResponse.json({ ok: false, error: 'File must be 10MB or smaller.' }, { status: 413 });
  }

  // Honeypot: real users never see or fill this field. Any bot that fills
  // every field on the form trips it, and we silently reject.
  const honeypot = String(formData.get('mz_trap') || '').trim();
  if (honeypot) {
    console.warn('[workshop-signup] honeypot filled, submission dropped');
    // Respond as if successful so the bot doesn't learn the honeypot worked,
    // but do not process or log the submission as real.
    return NextResponse.json({ ok: true });
  }

  const workshopType = String(formData.get('workshopType') || '').trim();
  const fullName = oneLine(formData.get('fullName'));
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const bingxUid = oneLine(formData.get('bingxUid'));
  const message = manyLines(formData.get('message'));
  const proof = formData.get('proof');

  const errors: Record<string, string> = {};

  if (workshopType !== 'beginner' && workshopType !== 'live' && workshopType !== 'jumpstart') {
    errors.workshopType = 'Unknown workshop type.';
  }
  if (!fullName) errors.fullName = 'Full name is required.';
  else if (fullName.length > 200) errors.fullName = 'Full name is too long.';
  if (email.length > 200 || !EMAIL.test(email)) errors.email = 'A valid email address is required.';
  // The workshop is free: the deposit proof and BingX UID are only for desk access,
  // so both are optional. A proof needs a UID so the team can match it to the account.
  const hasProof = proof instanceof File && proof.size > 0;
  if (bingxUid.length > 40) {
    errors.bingxUid = 'BingX UID is too long.';
  } else if (bingxUid && !/^[0-9]+$/.test(bingxUid)) {
    errors.bingxUid = 'BingX UID must contain numbers only.';
  } else if (hasProof && !bingxUid) {
    errors.bingxUid = 'BingX UID is required with a deposit proof.';
  }
  if (!message) errors.message = 'A message is required.';
  else if (message.length > 5000) errors.message = 'Message is too long.';

  let proofFile: File | null = null;
  if (proof instanceof File && hasProof) {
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
    console.warn('[workshop-signup] rate limited');
    return NextResponse.json({ ok: false, error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[workshop-signup] RESEND_API_KEY is not set');
    return NextResponse.json(UNAVAILABLE, { status: 503 });
  }

  const proofBuffer = proofFile ? Buffer.from(await proofFile.arrayBuffer()) : null;
  const proofExt = proofBuffer ? imageExtension(proofBuffer) : null;
  if (proofBuffer && !proofExt) {
    console.warn('[workshop-signup] upload is not a PNG or JPEG');
    return NextResponse.json(
      { ok: false, error: 'Validation failed.', errors: { proof: 'Only JPG or PNG images are accepted.' } },
      { status: 400 },
    );
  }

  {
    try {
      const resend = new Resend(apiKey);
      const attachments = proofBuffer ? [{ filename: `deposit-proof.${proofExt}`, content: proofBuffer }] : [];
      const innerCircle = proofFile ? 'Desk access request, deposit proof attached' : 'Workshop only, no deposit proof';
      const workshopLabel = WORKSHOP_LABELS[workshopType] || workshopType;

      const html = `
        <div style="font-family:Arial,sans-serif;color:#0b0f1a;font-size:15px;line-height:1.6">
          <h2 style="margin:0 0 16px">New workshop sign-up - ${escapeHtml(workshopLabel)}</h2>
          <p style="margin:4px 0"><strong>Name:</strong> ${escapeHtml(fullName)}</p>
          <p style="margin:4px 0"><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p style="margin:4px 0"><strong>Access:</strong> ${innerCircle}</p>
          <p style="margin:4px 0"><strong>BingX UID:</strong> ${bingxUid ? escapeHtml(bingxUid) : 'not given'}</p>
          <p style="margin:12px 0 4px"><strong>Message:</strong></p>
          <p style="margin:0 0 12px;white-space:pre-wrap">${escapeHtml(message)}</p>
        </div>
      `;

      const { error } = await resend.emails.send({
        from: process.env.RESEND_FROM || 'onboarding@resend.dev',
        to: NOTIFY_EMAIL,
        subject: `New workshop sign-up - ${workshopLabel} - ${fullName}${proofFile ? ' - desk access' : ''}`,
        html,
        attachments,
        replyTo: email,
      }, { idempotencyKey: idempotencyKey('workshop-signup', { workshopType, fullName, email, bingxUid, message }, proofBuffer) });
      if (error) {
        console.error(`[workshop-signup] Resend API returned an error: ${errorName(error)}`);
        return NextResponse.json(UNAVAILABLE, { status: 502 });
      }
    } catch (err) {
      console.error(`[workshop-signup] Resend send failed: ${errorName(err)}`);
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
