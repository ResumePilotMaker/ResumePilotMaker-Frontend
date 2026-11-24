import { memo, useEffect, useRef, useState } from "react";
import ResumePreview from "../editor/ResumePreview";

// Exact 96dpi A4 paper width (210mm) so scaled previews match the real A4 sheet.
const A4_WIDTH_PX = 794;

/**
 * Renders the REAL `<ResumePreview />` scaled smoothly to fit any card width.
 *
 * Keeps 100% WYSIWYG fidelity across all 6 Precision SaaS layouts (Two-Column
 * Sidebar, Swiss Rail, Editorial Split, Classic Serif, Tech Compact, Executive)
 * without duplicating template layout logic.
 */
const ScaledResumePreview = memo(function ScaledResumePreview({
  resume,
  template,
  aspectRatio = "210 / 260",
  className = "",
}) {
  const containerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(320);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return undefined;

    const update = () => {
      const next = node.getBoundingClientRect().width;
      if (next > 0) setContainerWidth(next);
    };
    update();

    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const scale = Math.max(0.2, containerWidth / A4_WIDTH_PX);

  return (
    <div
      ref={containerRef}
      style={{ aspectRatio }}
      className={`relative w-full overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-sm ${className}`}
    >
      <div
        className="cv-scaled-a4 pointer-events-none absolute left-0 top-0 origin-top-left select-none"
        style={{
          width: `${A4_WIDTH_PX}px`,
          transform: `scale(${scale})`,
        }}
        aria-hidden="true"
      >
        <ResumePreview resume={resume} template={template} />
      </div>
    </div>
  );
});

export default ScaledResumePreview;
