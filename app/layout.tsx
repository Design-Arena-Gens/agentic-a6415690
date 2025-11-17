import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sentiment Cut Agent for n8n',
  description:
    'Generate sentiment-aware cut plans and n8n workflow scaffolds for video editing pipelines.'
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
