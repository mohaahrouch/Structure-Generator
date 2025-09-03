import React, { useRef, useState, useEffect } from 'react';
import './generator.css'; // adjust path if needed

export default function ManualDivSlicer({ initialImage = null }) {
  const imgRef = useRef(null);
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);
  const dragRef = useRef(null);
  const idRef = useRef(1);

  const [imageSrc, setImageSrc] = useState(initialImage);
  const [mode, setMode] = useState('draw'); // 'draw' | 'move'
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPt, setStartPt] = useState(null);
  const [slices, setSlices] = useState([]); // { id, label, p: {left,top,width,height} }
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    return () => {
      if (imageSrc && imageSrc.startsWith && imageSrc.startsWith('blob:')) {
        try { URL.revokeObjectURL(imageSrc); } catch (e) {}
      }
    };
  }, [imageSrc]);

  function getLocalPoint(e) {
    const container = containerRef.current;
    if (!container) return { x: 0, y: 0 };
    const rect = container.getBoundingClientRect();
    const clientX = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0].clientX);
    const clientY = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0].clientY);
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    return { x: Math.max(0, x), y: Math.max(0, y) };
  }

  function toPercent(absRect, imgRect, offset) {
    const relLeft = Math.max(0, absRect.left - offset.x);
    const relTop = Math.max(0, absRect.top - offset.y);
    const iw = imgRect.width || 1;
    const ih = imgRect.height || 1;
    return {
      left: (relLeft / iw) * 100,
      top: (relTop / ih) * 100,
      width: (absRect.width / iw) * 100,
      height: (absRect.height / ih) * 100
    };
  }

  function pctStyle(p) {
    return {
      left: p.left + '%',
      top: p.top + '%',
      width: p.width + '%',
      height: p.height + '%'
    };
  }

  function onPointerDown(e) {
    if (mode !== 'draw') return;
    if (!imgRef.current) return;
    e.preventDefault();
    const pt = getLocalPoint(e);
    setStartPt(pt);
    setIsDrawing(true);
  }

  function onPointerMove(e) {
    if (!isDrawing || !startPt) return;
    e.preventDefault();
    const pt = getLocalPoint(e);
    const left = Math.min(startPt.x, pt.x);
    const top = Math.min(startPt.y, pt.y);
    const width = Math.max(1, Math.abs(pt.x - startPt.x));
    const height = Math.max(1, Math.abs(pt.y - startPt.y));

    const container = containerRef.current;
    const imgRect = imgRef.current.getBoundingClientRect();
    const cRect = container.getBoundingClientRect();
    const offsetX = imgRect.left - cRect.left;
    const offsetY = imgRect.top - cRect.top;

    const absRect = { left, top, width, height };
    const p = toPercent(absRect, { width: imgRect.width, height: imgRect.height }, { x: offsetX, y: offsetY });

    setSlices(prev => {
      const others = prev.filter(s => s.id !== '_preview');
      others.push({ id: '_preview', preview: true, p });
      return others;
    });
  }

  function onPointerUp(e) {
    if (!isDrawing) return;
    e.preventDefault();
    const preview = slices.find(s => s.id === '_preview');
    if (preview) {
      const id = idRef.current++;
      setSlices(prev => prev.filter(s => s.id !== '_preview').concat([{ id, label: 'div-' + id, p: preview.p }]));
      setActiveId(id);
    }
    setIsDrawing(false);
    setStartPt(null);
    setSlices(prev => prev.filter(s => s.id !== '_preview'));
  }

  function onFileChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setImageSrc(url);
  }

  function handleLoadClick() {
    if (fileInputRef.current) fileInputRef.current.click();
  }

  function removeSlice(id) {
    setSlices(prev => prev.filter(s => s.id !== id));
    if (activeId === id) setActiveId(null);
  }

  function updateLabel(id, label) {
    setSlices(prev => prev.map(s => s.id === id ? { ...s, label } : s));
  }

  function startMove(e, slice) {
    if (mode === 'draw') return;
    e.stopPropagation();
    const pt = getLocalPoint(e);
    const imgRect = imgRef.current.getBoundingClientRect();
    const cRect = containerRef.current.getBoundingClientRect();
    const offsetX = imgRect.left - cRect.left;
    const offsetY = imgRect.top - cRect.top;
    const absRect = {
      left: (slice.p.left / 100) * imgRect.width + offsetX,
      top: (slice.p.top / 100) * imgRect.height + offsetY,
      width: (slice.p.width / 100) * imgRect.width,
      height: (slice.p.height / 100) * imgRect.height
    };
    dragRef.current = { id: slice.id, startX: pt.x, startY: pt.y, rect: absRect, offset: { x: offsetX, y: offsetY }, mode: 'move' };
    setActiveId(slice.id);
    window.addEventListener('pointermove', moving);
    window.addEventListener('pointerup', endMove);
  }

  function startResize(e, slice) {
    e.stopPropagation();
    const pt = getLocalPoint(e);
    const imgRect = imgRef.current.getBoundingClientRect();
    const cRect = containerRef.current.getBoundingClientRect();
    const offsetX = imgRect.left - cRect.left;
    const offsetY = imgRect.top - cRect.top;
    const absRect = {
      left: (slice.p.left / 100) * imgRect.width + offsetX,
      top: (slice.p.top / 100) * imgRect.height + offsetY,
      width: (slice.p.width / 100) * imgRect.width,
      height: (slice.p.height / 100) * imgRect.height
    };
    dragRef.current = { id: slice.id, startX: pt.x, startY: pt.y, rect: absRect, offset: { x: offsetX, y: offsetY }, mode: 'resize' };
    setActiveId(slice.id);
    window.addEventListener('pointermove', moving);
    window.addEventListener('pointerup', endMove);
  }

  function moving(e) {
    const d = dragRef.current;
    if (!d) return;
    const pt = getLocalPoint(e);
    const dx = pt.x - d.startX;
    const dy = pt.y - d.startY;
    const newRect = { ...d.rect };

    if (d.mode === 'move') {
      newRect.left = d.rect.left + dx;
      newRect.top = d.rect.top + dy;
    } else if (d.mode === 'resize') {
      newRect.width = Math.max(5, d.rect.width + dx);
      newRect.height = Math.max(5, d.rect.height + dy);
    }

    const imgRect = imgRef.current.getBoundingClientRect();
    const p = toPercent(newRect, { width: imgRect.width, height: imgRect.height }, d.offset);
    setSlices(prev => prev.map(s => s.id === d.id ? { ...s, p } : s));
  }

  function endMove() {
    dragRef.current = null;
    window.removeEventListener('pointermove', moving);
    window.removeEventListener('pointerup', endMove);
  }

  // ===== UPDATED EXPORT: full-screen container; slices keep exact left/top/width/height percentages =====
  function exportHtml() {
    if (!imgRef.current) {
      alert('Load an image first before exporting.');
      return;
    }

    // Use the recorded percentage positions directly as inline styles on absolutely positioned divs.
    // The export uses a full-screen fixed container (.mds-export-root) and a stretched background element (.mds-export-bg).
    // We intentionally do NOT set any body styles — everything is scoped inside .mds-export-root.
    const bg = imageSrc || '';
    let html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
    html += '<style>\n';
    // only style the export root and its children (no body styles)
    html += '.mds-export-root{position:fixed;left:0;top:0;right:0;bottom:0;overflow:hidden}\n';
    // stretch background to fill the container so percentages map directly
    html += '.mds-export-bg{position:absolute;left:0;top:0;right:0;bottom:0;background-repeat:no-repeat;background-position:0 0;background-size:100% 100%;z-index:0}\n';
    html += '.mds-export-overlay{position:absolute;left:0;top:0;right:0;bottom:0;z-index:1}\n';
    html += '.mds-export-overlay .slice{position:absolute;box-sizing:border-box;border:1px dashed rgba(0,0,0,0.25);background:rgba(0,173,181,0.06);display:flex;align-items:center;justify-content:center;overflow:hidden}\n';
    html += '.mds-export-overlay .slice .label{font-size:12px;padding:4px}\n';
    html += '</style></head><body>\n';

    html += '<div class="mds-export-root">';
    // background element uses background-image so we don't touch body
    html += `<div class="mds-export-bg" style="background-image:url('${bg.replace(/'/g, '%27')}')"></div>`;
    html += '<div class="mds-export-overlay">';

    for (let i = 0; i < slices.length; i++) {
      const s = slices[i];
      // sanitize numbers and clamp
      const left = Math.max(0, Math.min(100, Number(s.p.left || 0)));
      const top = Math.max(0, Math.min(100, Number(s.p.top || 0)));
      const width = Math.max(0.1, Math.min(100, Number(s.p.width || 0)));
      const height = Math.max(0.1, Math.min(100, Number(s.p.height || 0)));
      const label = (s.label || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      const style = `left:${left}%;top:${top}%;width:${width}%;height:${height}%;`;
      html += `<div class="slice" style="${style}"><div class="label">${label}</div></div>\n`;
    }

    html += '</div>'; // overlay
    html += '</div>'; // root

    html += '</body></html>';

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'page.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  // ===== end export =====

  return (
    <div className="mds-root">
      <header className="mds-header">
        <h2>MOCODE Structure Generator </h2>
        <div className="mds-controls">
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFileChange} />
          <button type="button" onClick={handleLoadClick}>Load image</button>
          <button type="button" onClick={() => setMode('draw')} className={mode === 'draw' ? 'active' : ''}>Draw</button>
          <button type="button" onClick={() => setMode('move')} className={mode === 'move' ? 'active' : ''}>Move</button>
          <button type="button" onClick={exportHtml}>Export Fullscreen CODE</button>
        </div>
      </header>

      <div className="mds-wrap">
        <div
          className="mds-canvas-wrap"
          ref={containerRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        >
          <div className="mds-image-container">
            {imageSrc ? (
              <img id="mds-bg" ref={imgRef} src={imageSrc} alt="background" draggable={false} />
            ) : (
              <div className="mds-placeholder">No image loaded</div>
            )}
          </div>

          {slices.map(s => (
            <div
              key={s.id}
              className={`mds-slice ${s.id === activeId ? 'active' : ''}`}
              style={pctStyle(s.p)}
              onPointerDown={e => startMove(e, s)}
            >
              <div className="mds-label">{s.label}</div>
              <div className="mds-handle" onPointerDown={e => startResize(e, s)} />
            </div>
          ))}
        </div>

        <aside className="mds-side">
          <h3>Elements</h3>
          {slices.length === 0 && <div className="mds-empty">No slices yet — draw on the image to create them.</div>}
          <div className="mds-slices-list">
            {slices.map(s => (
              <div key={s.id} className="mds-slice-item">
                <input value={s.label} onChange={e => updateLabel(s.id, e.target.value)} />
                <button onClick={() => removeSlice(s.id)}>Delete</button>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
