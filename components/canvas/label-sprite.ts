import * as THREE from "three";

export interface LabelSpriteOptions {
  text: string;
  accentColor?: string;
  isRoot?: boolean;
  isDirect?: boolean;
  withBadge?: boolean;
}

export interface BuiltLabelSprite {
  texture: THREE.CanvasTexture;
  aspect: number;
  baseHeight: number;
}

/**
 * Generates a crisp Retina CanvasTexture pill label so node names stay razor
 * sharp at any zoom level without fuzzy SDF outlines bleeding over dense edges.
 */
export function buildLabelTexture({
  text,
  accentColor = "#e2b872",
  isRoot = false,
  isDirect = true,
  withBadge = true,
}: LabelSpriteOptions): BuiltLabelSprite {
  const scale = 2;
  const fontSize = (isRoot ? 15 : isDirect ? 13 : 11.5) * scale;
  const padX = (isRoot ? 13 : 10) * scale;
  const padY = (isRoot ? 7 : 5.5) * scale;
  const dotSize = withBadge && !isRoot ? 3.5 * scale : 0;
  const dotGap = dotSize > 0 ? 7 * scale : 0;

  const font = `${isRoot ? 600 : 500} ${fontSize}px "IBM Plex Mono", "JetBrains Mono", ui-monospace, monospace`;

  const displayText = text.length > 28 ? `${text.slice(0, 27)}…` : text;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  let textWidth = displayText.length * fontSize * 0.6;
  if (ctx) {
    ctx.font = font;
    textWidth = ctx.measureText(displayText).width;
  }

  canvas.width = Math.max(8, Math.ceil(textWidth + padX * 2 + dotSize * 2 + dotGap));
  canvas.height = Math.max(8, Math.ceil(fontSize + padY * 2));

  if (ctx) {
    const r = (isRoot ? 6 : 5) * scale;
    const strokeW = 1.5;
    const inset = strokeW;
    const w = canvas.width - strokeW * 2;
    const h = canvas.height - strokeW * 2;

    if (withBadge) {
      ctx.fillStyle = isRoot
        ? "rgba(18, 15, 11, 0.9)"
        : "rgba(10, 11, 15, 0.84)";
      ctx.strokeStyle = isRoot
        ? "rgba(226, 184, 114, 0.72)"
        : "rgba(244, 243, 239, 0.2)";
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      ctx.roundRect(inset, inset, w, h, r);
      ctx.fill();
      ctx.stroke();

      if (!isRoot && dotSize > 0) {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(padX + dotSize, canvas.height / 2, dotSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.font = font;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = isRoot ? "#f4e4c4" : "#f4f3ef";
    ctx.fillText(
      displayText,
      padX + (dotSize > 0 ? dotSize * 2 + dotGap : 0),
      canvas.height / 2 + 0.5,
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const aspect = canvas.width / canvas.height;
  const baseHeight = isRoot ? 0.54 : isDirect ? 0.42 : 0.34;
  return { texture, aspect, baseHeight };
}
