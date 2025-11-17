# Sentiment Cut Agent for n8n

Interactive web agent that turns your transcript into sentiment-aware cut plans and an automation-ready n8n workflow. Paste a script, tune sensitivity, and instantly get highlight segments, editorial cues, and a scaffold JSON you can import into n8n to orchestrate video trimming.

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
npm install
npm run dev
```

Visit `http://localhost:3000` to use the agent.

### Production Build

```bash
npm run build
npm start
```

## How It Works

- **Transcript ingestion** – Paste raw transcription or scene notes.
- **Sentiment chunking** – Adjustable windowed sentiment analysis groups adjacent sentences, merging spans with similar tone.
- **Editorial cues** – Generates human-readable prompts to punch in, hold, or cut away based on emotional swings.
- **n8n workflow scaffold** – Renders a ready-made JSON workflow featuring a webhook trigger, Function node for sentiment scoring, branching IF nodes, and a notification output.

## n8n Integration

1. Copy the JSON from the “n8n Workflow Scaffold” panel.
2. In n8n, choose **Import from Clipboard** and paste the JSON.
3. Update credentials (email, storage, etc.) to suit your environment.
4. Connect the webhook trigger to your transcription source and extend downstream actions (e.g., Descript, Auto-Editor, Frame.io).

## Configuration Tips

- Increase the **Analysis Window** to smooth tone changes and generate broader cuts.
- Reduce the **Swing Threshold** for a more aggressive detector that marks subtle emotional shifts.
- Re-run the analysis with revised thresholds until the cue list aligns with your creative direction.

## Tech Stack

- Next.js 14 App Router
- React 18
- Sentiment (lexicon-based sentiment scoring)
- Modern CSS with glassmorphism-inspired styling

## License

MIT
