import Sentiment from 'sentiment';

const sentimentEngine = new Sentiment();

const EMOTION_SCOPE = [
  { label: 'high-energy positive', min: 0.6 },
  { label: 'warm positive', min: 0.2 },
  { label: 'neutral / informative', min: -0.19 },
  { label: 'tension / concern', min: -0.5 },
  { label: 'critical / urgent', min: -1 }
];

export interface SentenceScore {
  index: number;
  text: string;
  sentiment: number;
}

export interface SegmentPlan {
  id: string;
  startSentence: number;
  endSentence: number;
  averageSentiment: number;
  dominantEmotion: string;
  cue: string;
}

export interface AnalysisPlan {
  summary: string;
  segments: SegmentPlan[];
  cues: string[];
  workflowScaffold: string;
}

export function analyzeTranscript(
  transcript: string,
  windowSize: number,
  swingThreshold: number
): AnalysisPlan {
  const sentences = segmentSentences(transcript);
  const scored = sentences.map((text, index) => ({
    index,
    text,
    sentiment: sentimentEngine.analyze(text).comparative
  }));

  const segments = deriveSegments(scored, windowSize, swingThreshold);
  const cues = buildCues(segments);
  const summary = buildSummary(segments, sentences.length);
  const workflowScaffold = generateWorkflowScaffold(windowSize, swingThreshold);

  return { summary, segments, cues, workflowScaffold };
}

function segmentSentences(input: string): string[] {
  return input
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

function deriveSegments(
  scores: SentenceScore[],
  windowSize: number,
  swingThreshold: number
): SegmentPlan[] {
  if (!scores.length) {
    return [];
  }

  const windows: SegmentPlan[] = [];
  for (let start = 0; start < scores.length; start += windowSize) {
    const chunk = scores.slice(start, start + windowSize);
    if (!chunk.length) continue;

    const average = chunk.reduce((total, item) => total + item.sentiment, 0) / chunk.length;
    const dominantEmotion = findEmotion(average);
    windows.push({
      id: `${windows.length + 1}`,
      startSentence: chunk[0].index + 1,
      endSentence: chunk[chunk.length - 1].index + 1,
      averageSentiment: average,
      dominantEmotion,
      cue: buildCue(chunk, average, dominantEmotion)
    });
  }

  if (windows.length <= 1) {
    return windows;
  }

  const filtered: SegmentPlan[] = [windows[0]];
  for (let i = 1; i < windows.length; i++) {
    const prev = filtered[filtered.length - 1];
    const current = windows[i];
    const swing = Math.abs(current.averageSentiment - prev.averageSentiment);
    if (swing >= swingThreshold) {
      filtered.push(current);
    } else {
      const merged = mergeSegments(prev, current);
      filtered[filtered.length - 1] = merged;
    }
  }

  return filtered.map((segment, index) => ({
    ...segment,
    id: `${index + 1}`
  }));
}

function mergeSegments(a: SegmentPlan, b: SegmentPlan): SegmentPlan {
  const average = (a.averageSentiment + b.averageSentiment) / 2;
  return {
    id: a.id,
    startSentence: a.startSentence,
    endSentence: b.endSentence,
    averageSentiment: average,
    dominantEmotion: findEmotion(average),
    cue: `${a.cue} → ${b.cue}`
  };
}

function findEmotion(score: number): string {
  for (const scope of EMOTION_SCOPE) {
    if (score >= scope.min) {
      return scope.label;
    }
  }
  return 'neutral';
}

function buildCue(chunk: SentenceScore[], average: number, emotion: string): string {
  const snippet = chunk
    .map((item) => item.text)
    .join(' ')
    .slice(0, 180)
    .trim();
  const tone = average >= 0.2 ? 'lean into positivity' : average <= -0.2 ? 'flag for tension' : 'use as pacing neutral';
  return `${emotion.toUpperCase()} • ${tone}. Key lines: "${snippet}${snippet.endsWith('.') ? '' : '…'}"`;
}

function buildCues(segments: SegmentPlan[]): string[] {
  return segments.map((segment) => {
    const verb = segment.averageSentiment >= 0.25 ? 'Punch in' : segment.averageSentiment <= -0.25 ? 'Cut away' : 'Hold steady';
    return `${verb} around sentences ${segment.startSentence}-${segment.endSentence} to emphasize ${segment.dominantEmotion}.`;
  });
}

function buildSummary(segments: SegmentPlan[], totalSentences: number): string {
  if (!segments.length) {
    return 'Transcript lacks enough signal for actionable sentiment cuts.';
  }

  const positive = segments.filter((segment) => segment.averageSentiment >= 0.25).length;
  const negative = segments.filter((segment) => segment.averageSentiment <= -0.25).length;
  const neutral = segments.length - positive - negative;

  return `Analyzed ${totalSentences} sentences: ${positive} uplift moments, ${negative} tension pivots, ${neutral} steady beats. Use the cues below to choreograph your edit.`;
}

function generateWorkflowScaffold(windowSize: number, swingThreshold: number): string {
  const workflow = {
    name: 'Sentiment Cut Agent',
    nodes: [
      {
        parameters: {
          path: 'sentiment-cut-agent',
          responseMode: 'onReceived'
        },
        id: 'Webhook_Trigger',
        name: 'Webhook Trigger',
        type: 'n8n-nodes-base.webhook',
        typeVersion: 2,
        position: [200, 300]
      },
      {
        parameters: {
          functionCode: `const Sentiment = require('sentiment');\nconst engine = new Sentiment();\nconst sentences = Object.values(items[0].json.transcript || {}).join(' ').split(/(?<=[.!?])\\s+/).filter(Boolean);\nconst windowSize = ${windowSize};\nconst swingThreshold = ${swingThreshold};\n\nfunction buildSegments(sentences) {\n  const scored = sentences.map((text, index) => ({ index, text, score: engine.analyze(text).comparative }));\n  const segments = [];\n  for (let i = 0; i < scored.length; i += windowSize) {\n    const slice = scored.slice(i, i + windowSize);\n    if (!slice.length) continue;\n    const avg = slice.reduce((sum, item) => sum + item.score, 0) / slice.length;\n    segments.push({ id: segments.length + 1, startSentence: slice[0].index + 1, endSentence: slice[slice.length - 1].index + 1, averageSentiment: avg });\n  }\n  return segments;\n}\n\nreturn [{ json: { segments: buildSegments(sentences) } }];`
        },
        id: 'Function_Sentiment',
        name: 'Analyze Sentiment',
        type: 'n8n-nodes-base.function',
        typeVersion: 1,
        position: [500, 300]
      },
      {
        parameters: {
          conditions: {
            number: [
              {
                leftValue: '={{$json["averageSentiment"]}}',
                operation: 'smaller',
                rightValue: -0.25
              }
            ]
          }
        },
        id: 'If_Tension',
        name: 'Is Tension?',
        type: 'n8n-nodes-base.if',
        typeVersion: 1,
        position: [800, 220]
      },
      {
        parameters: {
          fieldToSplitOut: 'segments',
          options: {}
        },
        id: 'ItemLists',
        name: 'Split Segments',
        type: 'n8n-nodes-base.itemLists',
        typeVersion: 1,
        position: [680, 300]
      },
      {
        parameters: {
          conditions: {
            number: [
              {
                leftValue: '={{$json["averageSentiment"]}}',
                operation: 'larger',
                rightValue: 0.25
              }
            ]
          }
        },
        id: 'If_Uplift',
        name: 'Is Uplift?',
        type: 'n8n-nodes-base.if',
        typeVersion: 1,
        position: [800, 380]
      },
      {
        parameters: {
          subject: 'Sentiment Cut Cue',
          text: '={{JSON.stringify($json, null, 2)}}'
        },
        id: 'Notify',
        name: 'Send Cue',
        type: 'n8n-nodes-base.emailSend',
        typeVersion: 2,
        position: [1040, 300]
      }
    ],
    connections: {
      'Webhook Trigger': {
        main: [[{ node: 'Analyze Sentiment', type: 'main', index: 0 }]]
      },
      'Analyze Sentiment': {
        main: [[{ node: 'Split Segments', type: 'main', index: 0 }]]
      },
      'Split Segments': {
        main: [
          [{ node: 'Is Tension?', type: 'main', index: 0 }],
          [{ node: 'Is Uplift?', type: 'main', index: 0 }]
        ]
      },
      'Is Tension?': {
        main: [[{ node: 'Send Cue', type: 'main', index: 0 }], [{ node: 'Send Cue', type: 'main', index: 0 }]]
      },
      'Is Uplift?': {
        main: [[{ node: 'Send Cue', type: 'main', index: 0 }], [{ node: 'Send Cue', type: 'main', index: 0 }]]
      }
    }
  };

  return JSON.stringify(workflow, null, 2);
}
