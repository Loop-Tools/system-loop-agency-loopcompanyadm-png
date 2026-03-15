"use client";
import { useState, useRef, useEffect } from "react";
import { X, ZoomIn, ZoomOut, Check } from "lucide-react";

const SIZE = 280;

interface Props {
  src: string;
  onConfirm: (blob: Blob) => void;
  onCancel: () => void;
}

export default function ImageCropModal({ src, onConfirm, onCancel }: Props) {
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      // Auto-fit: scale so image fills the circle
      const fit = Math.max(SIZE / img.naturalWidth, SIZE / img.naturalHeight);
      setScale(fit);
      setOffset({ x: 0, y: 0 });
    };
    img.src = src;
  }, [src]);

  useEffect(() => { draw(); });

  function draw() {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, SIZE, SIZE);

    ctx.save();
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, Math.PI * 2);
    ctx.clip();

    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    const x = SIZE / 2 - w / 2 + offset.x;
    const y = SIZE / 2 - h / 2 + offset.y;
    ctx.drawImage(img, x, y, w, h);
    ctx.restore();

    ctx.strokeStyle = "#e67efa";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  function startDrag(clientX: number, clientY: number) {
    setDragging(true);
    dragStart.current = { x: clientX, y: clientY, ox: offset.x, oy: offset.y };
  }

  function moveDrag(clientX: number, clientY: number) {
    if (!dragging) return;
    setOffset({
      x: dragStart.current.ox + (clientX - dragStart.current.x),
      y: dragStart.current.oy + (clientY - dragStart.current.y),
    });
  }

  function handleConfirm() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => { if (blob) onConfirm(blob); }, "image/jpeg", 0.92);
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-[#1a0d2c]">Ajustar foto de perfil</h2>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-xs text-slate-400 text-center mb-4">Arraste para reposicionar · Slider para zoom</p>

        <div className="flex justify-center mb-4">
          <canvas
            ref={canvasRef}
            width={SIZE}
            height={SIZE}
            className="rounded-full select-none"
            style={{ cursor: dragging ? "grabbing" : "grab", touchAction: "none", width: SIZE, height: SIZE }}
            onMouseDown={(e) => startDrag(e.clientX, e.clientY)}
            onMouseMove={(e) => moveDrag(e.clientX, e.clientY)}
            onMouseUp={() => setDragging(false)}
            onMouseLeave={() => setDragging(false)}
            onTouchStart={(e) => { e.preventDefault(); const t = e.touches[0]; startDrag(t.clientX, t.clientY); }}
            onTouchMove={(e) => { e.preventDefault(); const t = e.touches[0]; moveDrag(t.clientX, t.clientY); }}
            onTouchEnd={() => setDragging(false)}
          />
        </div>

        <div className="flex items-center gap-3 mb-5">
          <ZoomOut className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <input type="range" min="0.3" max="4" step="0.05" value={scale}
            onChange={(e) => setScale(parseFloat(e.target.value))}
            className="flex-1" style={{ accentColor: "#e67efa" }} />
          <ZoomIn className="w-4 h-4 text-slate-400 flex-shrink-0" />
        </div>

        <div className="flex gap-2">
          <button onClick={handleConfirm}
            className="flex-1 flex items-center justify-center gap-2 font-bold py-2.5 rounded-lg transition-opacity hover:opacity-90"
            style={{ background: "#e67efa", color: "#1a0d2c" }}>
            <Check className="w-4 h-4" /> Confirmar
          </button>
          <button onClick={onCancel}
            className="flex-1 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
