import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/theme/theme-provider';

export const metadata: Metadata = {
  title: 'MindMapper - Visual Brainstorming & Mind Mapping',
  description:
    'High-performance, local-first visual canvas for organizing ideas, neural diagrams, and brainstorming with squircle nodes, smart synaptic routing, and instant export.',
  keywords: [
    'mindmap',
    'mind mapper',
    'brainstorming',
    'canvas',
    'diagrams',
    'visual notes',
    'open source mindmap',
    'local first',
  ],
  authors: [{ name: 'Efe (Epheos)' }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased selection:bg-primary/20">
        <ThemeProvider defaultTheme="system" storageKey="mind_mapper_theme">
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
