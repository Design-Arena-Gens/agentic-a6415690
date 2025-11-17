'use client';

import { FormEvent, useMemo, useState } from 'react';

interface SegmentResult {
  id: string;
  startSentence: number;
  endSentence: number;
  averageSentiment: number;
  dominantEmotion: string;
  cue: string;
}

interface AnalysisResponse {
  summary: string;
  segments: SegmentResult[];
  workflowScaffold: string;
  cues: string[];
}

const initialPrompt = `Hey team! In this clip we explore how sentiment analysis unlocks smarter editing decisions.\n\nThe host opens by explaining the value of understanding viewer emotions. Then a guest tells an inspiring success story about using AI to measure excitement. We close with a CTA that encourages people to try automated analysis in their own projects.`;

export default function HomePage() {
  const [transcript, setTranscript] = useState(initialPrompt);
  const [windowSize, setWindowSize] = useState(3);
  const [swingThreshold, setSwingThreshold] = useState(0.6);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResponse | null>(null);

  const segmentPreview = useMemo(() => {
    if (!result) return null;
    return result.segments.map((segment) => (
      <div key={segment.id} className="segment">
        <div className="segment-heading">
          <span className="segment-id">Segment {segment.id}</span>
          <span className="segment-sentiment">
            Avg Sentiment: {segment.averageSentiment.toFixed(2)}
          </span>
        </div>
        <p className="segment-body">{segment.cue}</p>
        <div className="segment-meta">
          <span>Sentences {segment.startSentence}–{segment.endSentence}</span>
          <span>Dominant emotion: {segment.dominantEmotion}</span>
        </div>
      </div>
    ));
  }, [result]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          transcript,
          windowSize,
          swingThreshold
        })
      });

      if (!response.ok) {
        throw new Error('Unable to analyze sentiment right now.');
      }

      const data = (await response.json()) as AnalysisResponse;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <header className="hero">
        <h1>n8n Sentiment Cut Agent</h1>
        <p>
          Feed in a transcript and instantly generate sentiment-aware cut points plus an
          automation-ready n8n workflow scaffold for trimming highlight reels.
        </p>
      </header>

      <section className="panel">
        <form onSubmit={handleSubmit} className="form">
          <label className="label" htmlFor="transcript">
            Transcript or Scene Notes
          </label>
          <textarea
            id="transcript"
            className="textarea"
            value={transcript}
            onChange={(event) => setTranscript(event.target.value)}
            rows={12}
            placeholder="Paste your transcript or scene outline here"
            required
          />

          <div className="control-grid">
            <label className="label" htmlFor="windowSize">
              Analysis Window (sentences per chunk)
            </label>
            <input
              id="windowSize"
              type="number"
              className="input"
              value={windowSize}
              min={2}
              max={8}
              onChange={(event) => setWindowSize(Number(event.target.value))}
            />

            <label className="label" htmlFor="swingThreshold">
              Swing Threshold (0–1 sensitivity)
            </label>
            <input
              id="swingThreshold"
              type="number"
              className="input"
              value={swingThreshold}
              min={0.1}
              max={1}
              step={0.05}
              onChange={(event) => setSwingThreshold(Number(event.target.value))}
            />
          </div>

          <button className="button" type="submit" disabled={loading}>
            {loading ? 'Analyzing…' : 'Generate Cut Plan'}
          </button>
          {error ? <p className="error">{error}</p> : null}
        </form>
      </section>

      {result ? (
        <section className="results">
          <div className="panel">
            <h2>Cut Strategy</h2>
            <p className="summary">{result.summary}</p>
            <h3>Recommended Segments</h3>
            <div className="segments">{segmentPreview}</div>
          </div>

          <div className="panel">
            <h2>n8n Workflow Scaffold</h2>
            <p>
              Drop this JSON into n8n&apos;s import dialog to bootstrap an automation that performs
              transcript ingestion, sentiment scoring, and cut decision routing.
            </p>
            <pre className="code-block">
{result.workflowScaffold}
            </pre>
            <h3>Actionable Cues</h3>
            <ul className="cue-list">
              {result.cues.map((cue) => (
                <li key={cue}>{cue}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </main>
  );
}
