import React, { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, RotateCw, X } from 'lucide-react';

interface CropRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

type DragMode = 'none' | 'move' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

export const ImageCropModal: React.FC<{
  file: File;
  title?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}> = ({ file, title = 'Crop Image', busy = false, onCancel, onConfirm }) => {
  const [imgUrl, setImgUrl] = useState<string>('');
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [crop, setCrop] = useState<CropRect>({
    left: 0,
    top: 0,
    right: 1,
    bottom: 1,
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragModeRef = useRef<DragMode>('none');
  const dragStartRef = useRef<{ x: number; y: number; crop: CropRect } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    setImgUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const getFittedRect = () => {
    const el = containerRef.current;
    if (!el || !imgSize) return null;
    const boxW = el.clientWidth;
    const boxH = el.clientHeight;
    const imgAspect = imgSize.w / imgSize.h;
    const boxAspect = boxW / boxH;
    let w: number;
    let h: number;
    if (imgAspect > boxAspect) {
      w = boxW;
      h = w / imgAspect;
    } else {
      h = boxH;
      w = h * imgAspect;
    }
    return {
      left: (boxW - w) / 2,
      top: (boxH - h) / 2,
      width: w,
      height: h,
    };
  };

  const handlePointerDown = (e: React.PointerEvent, mode: DragMode) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragModeRef.current = mode;
    dragStartRef.current = { x: e.clientX, y: e.clientY, crop: { ...crop } };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const mode = dragModeRef.current;
    const start = dragStartRef.current;
    const rect = getFittedRect();
    if (mode === 'none' || !start || !rect) return;

    const dx = (e.clientX - start.x) / rect.width;
    const dy = (e.clientY - start.y) / rect.height;
    const minSize = 0.1;
    const c = start.crop;

    if (mode === 'move') {
      const w = c.right - c.left;
      const h = c.bottom - c.top;
      const nl = Math.max(0, Math.min(1 - w, c.left + dx));
      const nt = Math.max(0, Math.min(1 - h, c.top + dy));
      setCrop({ left: nl, top: nt, right: nl + w, bottom: nt + h });
      return;
    }

    let { left, top, right, bottom } = c;
    if (mode === 'topLeft' || mode === 'bottomLeft') {
      left = Math.max(0, Math.min(right - minSize, c.left + dx));
    }
    if (mode === 'topRight' || mode === 'bottomRight') {
      right = Math.min(1, Math.max(left + minSize, c.right + dx));
    }
    if (mode === 'topLeft' || mode === 'topRight') {
      top = Math.max(0, Math.min(bottom - minSize, c.top + dy));
    }
    if (mode === 'bottomLeft' || mode === 'bottomRight') {
      bottom = Math.min(1, Math.max(top + minSize, c.bottom + dy));
    }
    setCrop({ left, top, right, bottom });
  };

  const handlePointerUp = () => {
    dragModeRef.current = 'none';
    dragStartRef.current = null;
  };

  const handleRotate = () => {
    const img = imgRef.current;
    if (!img || !imgSize || busy) return;
    const canvas = document.createElement('canvas');
    canvas.width = imgSize.h;
    canvas.height = imgSize.w;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(Math.PI / 2);
    ctx.drawImage(img, -imgSize.w / 2, -imgSize.h / 2);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const nextUrl = URL.createObjectURL(blob);
        setImgUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return nextUrl;
        });
        setImgSize({ w: canvas.width, h: canvas.height });
        setCrop({ left: 0, top: 0, right: 1, bottom: 1 });
      },
      'image/jpeg',
      0.92
    );
  };

  const handleConfirm = async () => {
    const img = imgRef.current;
    if (!img || !imgSize || busy) return;

    const sx = Math.round(crop.left * imgSize.w);
    const sy = Math.round(crop.top * imgSize.h);
    const sw = Math.max(1, Math.round((crop.right - crop.left) * imgSize.w));
    const sh = Math.max(1, Math.round((crop.bottom - crop.top) * imgSize.h));

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const outW = Math.max(1, Math.round(sw * scale));
    const outH = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
    );
    if (!blob) return;

    const croppedFile = new File(
      [blob],
      file.name.replace(/\.[^.]+$/, '') + '.jpg',
      { type: 'image/jpeg' }
    );
    onConfirm(croppedFile);
  };

  const fitted = getFittedRect();

  const handleStyle = (pos: React.CSSProperties): React.CSSProperties => ({
    position: 'absolute',
    width: 22,
    height: 22,
    background: '#FFFFFF',
    border: '2.5px solid #0284C7',
    borderRadius: '50%',
    transform: 'translate(-50%, -50%)',
    touchAction: 'none',
    zIndex: 4,
    ...pos,
  });

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: '#0F172A',
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top AppBar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          background: '#1E293B',
          color: '#FFFFFF',
          borderBottom: '1px solid #334155',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={onCancel}
            style={{ background: 'none', border: 0, color: '#FFFFFF', cursor: 'pointer', padding: 4, display: 'flex' }}
          >
            <X size={22} />
          </button>
          <span style={{ fontWeight: 700, fontSize: 16 }}>{title}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            disabled={busy || !imgSize}
            onClick={handleRotate}
            title="Rotate 90°"
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 0,
              color: '#FFFFFF',
              borderRadius: 8,
              padding: '7px 10px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 13,
            }}
          >
            <RotateCw size={15} />
            <span>Rotate</span>
          </button>
          <button
            type="button"
            onClick={() => setCrop({ left: 0, top: 0, right: 1, bottom: 1 })}
            title="Reset"
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: 0,
              color: '#FFFFFF',
              borderRadius: 8,
              padding: '7px 10px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 13,
            }}
          >
            <RotateCcw size={15} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            disabled={busy || !imgSize}
            onClick={handleConfirm}
            style={{
              background: '#0284C7',
              border: 0,
              color: '#FFFFFF',
              borderRadius: 8,
              padding: '7px 14px',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 13.5,
              fontWeight: 700,
            }}
          >
            <Check size={16} />
            <span>{busy ? '...' : 'Done'}</span>
          </button>
        </div>
      </div>

      {/* Crop Area */}
      <div
        style={{
          flex: 1,
          padding: 14,
          display: 'flex',
          overflow: 'hidden',
        }}
      >
        <div
          ref={containerRef}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            flex: 1,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
        {imgUrl && (
          <img
            ref={imgRef}
            src={imgUrl}
            alt="Crop"
            onLoad={(e) => {
              const el = e.currentTarget;
              setImgSize({ w: el.naturalWidth, h: el.naturalHeight });
            }}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              pointerEvents: 'none',
              userSelect: 'none',
            }}
          />
        )}

        {fitted && (
          <div
            style={{
              position: 'absolute',
              left: fitted.left,
              top: fitted.top,
              width: fitted.width,
              height: fitted.height,
            }}
          >
            {/* Crop Selection Box */}
            <div
              onPointerDown={(e) => handlePointerDown(e, 'move')}
              style={{
                position: 'absolute',
                left: `${crop.left * 100}%`,
                top: `${crop.top * 100}%`,
                width: `${(crop.right - crop.left) * 100}%`,
                height: `${(crop.bottom - crop.top) * 100}%`,
                border: '2px solid #FFFFFF',
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.55)',
                cursor: 'move',
                touchAction: 'none',
              }}
            >
              {/* Corner Handles */}
              <div
                onPointerDown={(e) => handlePointerDown(e, 'topLeft')}
                style={handleStyle({ left: '0%', top: '0%', cursor: 'nwse-resize' })}
              />
              <div
                onPointerDown={(e) => handlePointerDown(e, 'topRight')}
                style={handleStyle({ left: '100%', top: '0%', cursor: 'nesw-resize' })}
              />
              <div
                onPointerDown={(e) => handlePointerDown(e, 'bottomLeft')}
                style={handleStyle({ left: '0%', top: '100%', cursor: 'nesw-resize' })}
              />
              <div
                onPointerDown={(e) => handlePointerDown(e, 'bottomRight')}
                style={handleStyle({ left: '100%', top: '100%', cursor: 'nwse-resize' })}
              />
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
