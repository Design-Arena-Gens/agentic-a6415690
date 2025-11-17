import { NextResponse } from 'next/server';
import { analyzeTranscript } from '@/app/lib/analyzer';

interface RequestBody {
  transcript?: string;
  windowSize?: number;
  swingThreshold?: number;
}

export async function POST(request: Request) {
  const body = (await request.json()) as RequestBody;
  const transcript = body.transcript?.trim();
  const windowSize = Math.min(Math.max(body.windowSize ?? 3, 2), 8);
  const swingThreshold = Math.min(Math.max(body.swingThreshold ?? 0.6, 0.1), 1);

  if (!transcript) {
    return NextResponse.json({ error: 'Transcript is required.' }, { status: 400 });
  }

  const plan = analyzeTranscript(transcript, windowSize, swingThreshold);

  return NextResponse.json(plan);
}
