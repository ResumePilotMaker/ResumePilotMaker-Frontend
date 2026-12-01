import { memo, useEffect, useRef, useState } from "react";
import ResumePreview from "../editor/ResumePreview";

const A4_WIDTH_PX = 794;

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
