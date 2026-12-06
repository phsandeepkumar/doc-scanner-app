import Anthropic from '@anthropic-ai/sdk';

/**
 * Server-side endpoint that reads the text in a document with Claude.
 *
 * This file runs on the computer that runs `npx expo start` (or on your web host),
 * never inside the app on the phone or in the browser. That is what keeps your
 * Anthropic API key secret: the key is read from the `.env.local` file here and is
 * never sent to the app.
 *
 * The app sends:   POST /api/extract-text  { pages: [{ mediaType, data }] }
 *   - for photos and scans: one entry per page, mediaType "image/jpeg" (or png/webp)
 *   - for PDFs: one entry with mediaType "application/pdf"
 *   - data is the file's contents as base64 (no "data:...;base64," prefix)
 * It gets back:    { text } or { error, code }
 */

const MODEL = 'claude-opus-5-5';

const INSTRUCTIONS = `You are the text reader inside a document scanner app.
Transcribe all of the text in the attached document exactly as written, in reading order.

- Keep the original wording, spelling, numbers and language. Do not translate, summarize or correct anything.
- Keep the structure: line breaks, headings, bullet points and paragraphs. Write tables as rows with columns separated by " | ".
- If there are several pages, put a line with "--- Page N ---" before each page after the first.
- Include handwriting if it is readable. Write [unreadable] for words you can't make out.
- Reply with the transcribed text only: no introduction, no comments, no Markdown code fences.
- If the document contains no readable text, reply with exactly: NO_TEXT_FOUND`;

type PageInput = { mediaType: string; data: string };

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

function errorResponse(status: number, code: string, error: string) {
  return Response.json({ error, code }, { status });
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return errorResponse(
      500,
      'missing_api_key',
      'The AI text reader is not set up yet. Add your Anthropic API key to a file named .env.local in the project folder (see the README), then restart "npx expo start".',
    );
  }

  let pages: PageInput[];
  try {
    const body = await request.json();
    pages = Array.isArray(body?.pages) ? body.pages : [];
  } catch {
    return errorResponse(400, 'bad_request', 'The app sent a request the server could not read.');
  }
  if (pages.length === 0 || pages.some((p) => typeof p?.data !== 'string' || !p.data)) {
    return errorResponse(400, 'bad_request', 'No document was sent to read.');
  }

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const page of pages) {
    if (page.mediaType === 'application/pdf') {
      content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: page.data } });
    } else if ((IMAGE_TYPES as readonly string[]).includes(page.mediaType)) {
      content.push({ type: 'image', source: { type: 'base64', media_type: page.mediaType as ImageType, data: page.data } });
    } else {
      return errorResponse(400, 'unsupported_file', `This file type (${page.mediaType}) can't be read yet.`);
    }
  }
  content.push({ type: 'text', text: 'Transcribe the text in this document.' });

  const client = new Anthropic();

  try {
    // Streaming avoids timeouts on long, multi-page documents.
    const message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 32000,
        // Plain transcription doesn't need deep reasoning, so keep it quick.
        output_config: { effort: 'low' },
        // If the model declines a document for safety reasons, retry on a fallback model.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: INSTRUCTIONS,
        messages: [{ role: 'user', content }],
      })
      .finalMessage();

    if (message.stop_reason === 'refusal') {
      return errorResponse(422, 'refused', 'The AI declined to read this document.');
    }

    const text = message.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('')
      .trim();

    if (!text || text === 'NO_TEXT_FOUND') {
      return Response.json({ text: '', noText: true });
    }
    return Response.json({ text, truncated: message.stop_reason === 'max_tokens' });
  } catch (error) {
    console.error('[extract-text] Claude request failed:', error);
    if (error instanceof Anthropic.AuthenticationError) {
      return errorResponse(401, 'invalid_api_key', 'Your Anthropic API key was not accepted. Check the key in .env.local, then restart "npx expo start".');
    }
    if (error instanceof Anthropic.PermissionDeniedError) {
      return errorResponse(403, 'permission_denied', 'Your Anthropic account is not allowed to use this model. Check your account at platform.claude.com.');
    }
    if (error instanceof Anthropic.RateLimitError) {
      return errorResponse(429, 'rate_limited', 'Too many requests right now. Wait a minute and try again.');
    }
    if (error instanceof Anthropic.BadRequestError) {
      const detail = error.message.toLowerCase();
      if (detail.includes('credit balance')) {
        return errorResponse(402, 'no_credits', 'Your Anthropic account is out of credits. Add credits at platform.claude.com, then try again.');
      }
      return errorResponse(400, 'bad_request', 'The AI could not read this file. It may be too large or damaged.');
    }
    if (error instanceof Anthropic.APIConnectionError) {
      return errorResponse(502, 'network', 'The server could not reach the AI service. Check your internet connection and try again.');
    }
    if (error instanceof Anthropic.APIError) {
      return errorResponse(502, 'ai_error', 'The AI service had a problem. Please try again in a moment.');
    }
    return errorResponse(500, 'server_error', 'Something went wrong while reading the text. Please try again.');
  }
}
