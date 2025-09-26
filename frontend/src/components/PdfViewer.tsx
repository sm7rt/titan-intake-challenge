import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import 'pdfjs-dist/web/pdf_viewer.css';
// Vite-specific worker import
// @ts-ignore - bundler provides Worker type
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker';
// Use workerPort with a dedicated Worker instance
(pdfjsLib as any).GlobalWorkerOptions.workerPort = new PdfWorker();

type DocMeta = { id: string; name: string; size: number; updatedAt: number };

export default function PdfViewer() {
  const [metadata, setMetadata] = useState<DocMeta | null>(null);
  const [doc, setDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const start = performance.now();
    fetch('/api/docs/local/metadata')
      .then(async (r) => {
        if (!r.ok) throw new Error('Failed to fetch metadata');
        return r.json();
      })
      .then((m: DocMeta) => {
        setMetadata(m);
        return (pdfjsLib as any).getDocument({ url: '/api/docs/local', rangeChunkSize: 65536 });
      })
      .then((loadingTask: any) => loadingTask.promise)
      .then((pdf: pdfjsLib.PDFDocumentProxy) => {
        setDoc(pdf);
        const ttfp = performance.now() - start;
        console.log('[perf] TTFP ms =', Math.round(ttfp));
        setLoading(false);
      })
      .catch((e: any) => {
        setError(e?.message || 'Load error');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const render = async () => {
      if (!doc || !canvasRef.current) return;
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = Math.max(window.devicePixelRatio || 1, 1);
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const start = performance.now();
      await page.render({ canvasContext: ctx, canvas, viewport, transform: [dpr, 0, 0, dpr, 0, 0] }).promise;
      if (!cancelled) {
        console.log('[perf] Page render ms =', Math.round(performance.now() - start));
      }
    };
    render();
    return () => {
      cancelled = true;
    };
  }, [doc, pageNumber]);

  const totalPages = doc?.numPages ?? 0;

  const goto = (n: number) => {
    if (!doc) return;
    const clamped = Math.min(Math.max(1, n), doc.numPages);
    setPageNumber(clamped);
  };

  const onJump = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const n = Number(data.get('page'));
    if (!Number.isFinite(n)) return;
    goto(n);
  };

  return (
    <div style={{ display: 'grid', gridTemplateRows: 'auto 1fr', height: '100vh' }}>
      <header style={{ padding: 12, borderBottom: '1px solid #eee', display: 'flex', gap: 12, alignItems: 'center' }}>
        <strong>{metadata?.name ?? 'Local PDF'}</strong>
        <span style={{ color: '#666' }}>Pages: {totalPages || '-'}</span>
        <form onSubmit={onJump} style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
          <button type="button" onClick={() => goto(1)}>First</button>
          <button type="button" onClick={() => goto(pageNumber - 1)}>Prev</button>
          <input name="page" type="number" min={1} max={totalPages} defaultValue={pageNumber} value={pageNumber} onChange={(e) => setPageNumber(+e.target.value)} style={{ width: 80 }} />
          <button type="submit">Go</button>
          <button type="button" onClick={() => goto(pageNumber + 1)}>Next</button>
          <button type="button" onClick={() => goto(totalPages)}>Last</button>
        </form>
        {loading && <span>Loading…</span>}
        {error && <span style={{ color: 'red' }}>{error}</span>}
      </header>
      <main style={{ overflow: 'auto', display: 'grid', placeItems: 'center', padding: 12 }}>
        <canvas ref={canvasRef} />
      </main>
    </div>
  );
}


