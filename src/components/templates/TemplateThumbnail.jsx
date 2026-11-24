import { FONT_STACKS, resolveTemplateDesign } from "../../utils/templates";

/**
 * Miniature visual preview of a Precision SaaS CV template.
 *
 * Mirrors each template's genuine structural layout (`executive`, `tech-compact`,
 * `sidebar-left`, `editorial-split`, `classic-serif`, `swiss-minimal`) and hex
 * palette from `template.design`. Accepts optional real `name` and `role`
 * (never invents placeholder people).
 */
const CompactThumbnail = ({ design }) => {
  if (design.layout === "sidebar-left") {
    return (
      <div
        data-thumb-layout="sidebar-left"
        className="h-12 w-9.5 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-white shadow-2xs"
        style={{ borderTop: `2.5px solid ${design.accent}` }}
      >
        <div className="grid h-full grid-cols-[36%_64%]">
          <div
            className="space-y-1 border-r border-slate-200 p-1"
            style={{ backgroundColor: design.surfaceTint }}
          >
            <div className="h-1 w-full rounded-xs bg-slate-700" />
            <div
              className="h-0.5 w-3/4 rounded-xs"
              style={{ backgroundColor: design.accent }}
            />
            <div className="mt-1 h-0.5 w-full rounded-xs bg-slate-300" />
          </div>
          <div className="space-y-1 p-1.5">
            <div
              className="h-1 w-2/3 rounded-xs"
              style={{ backgroundColor: design.accent }}
            />
            <div className="h-0.5 w-full rounded-xs bg-slate-200" />
            <div className="h-0.5 w-5/6 rounded-xs bg-slate-200" />
            <div className="h-0.5 w-3/4 rounded-xs bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  if (design.layout === "swiss-minimal") {
    return (
      <div
        data-thumb-layout="swiss-minimal"
        className="h-12 w-9.5 shrink-0 space-y-1 overflow-hidden rounded-md border border-slate-200 bg-white p-1.5 shadow-2xs"
        style={{ borderTop: `2.5px solid ${design.accent}` }}
      >
        <div className="h-1.5 w-2/3 rounded-xs bg-slate-900" />
        <div className="grid grid-cols-[28%_72%] gap-1 border-t border-slate-100 pt-1">
          <div
            className="h-1 w-full rounded-xs"
            style={{ backgroundColor: design.accent }}
          />
          <div className="space-y-0.5">
            <div className="h-0.5 w-full rounded-xs bg-slate-200" />
            <div className="h-0.5 w-4/5 rounded-xs bg-slate-200" />
          </div>
        </div>
        <div className="grid grid-cols-[28%_72%] gap-1 border-t border-slate-100 pt-1">
          <div
            className="h-1 w-full rounded-xs"
            style={{ backgroundColor: design.accent }}
          />
          <div className="h-0.5 w-5/6 rounded-xs bg-slate-200" />
        </div>
      </div>
    );
  }

  if (design.layout === "editorial-split") {
    return (
      <div
        data-thumb-layout="editorial-split"
        className="h-12 w-9.5 shrink-0 space-y-1 overflow-hidden rounded-md border border-slate-200 bg-white p-1.5 shadow-2xs"
        style={{ borderTop: `3px solid ${design.accent}` }}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-1">
          <div className="h-1.5 w-4 rounded-xs bg-slate-900" />
          <div className="h-1 w-2 rounded-xs bg-slate-300" />
        </div>
        <div
          className="h-2 rounded-xs"
          style={{
            backgroundColor: design.surfaceTint,
            borderLeft: `2px solid ${design.accent}`,
          }}
        />
        <div className="h-0.5 w-full rounded-xs bg-slate-200" />
      </div>
    );
  }

  if (design.layout === "classic-serif") {
    return (
      <div
        data-thumb-layout="classic-serif"
        className="h-12 w-9.5 shrink-0 space-y-1 overflow-hidden rounded-md border border-slate-200 bg-white p-1.5 shadow-2xs"
        style={{ borderTop: `2.5px solid ${design.accent}` }}
      >
        <div className="border-b border-slate-200 pb-1 text-center">
          <div className="mx-auto h-1 w-5 rounded-xs bg-slate-900" />
          <div
            className="mx-auto mt-0.5 h-0.5 w-3.5 rounded-xs"
            style={{ backgroundColor: design.accent }}
          />
        </div>
        <div className="h-0.5 w-full rounded-xs bg-slate-200" />
        <div className="h-0.5 w-5/6 rounded-xs bg-slate-200" />
        <div className="h-0.5 w-3/4 rounded-xs bg-slate-200" />
      </div>
    );
  }

  if (design.layout === "tech-compact") {
    return (
      <div
        data-thumb-layout="tech-compact"
        className="h-12 w-9.5 shrink-0 space-y-1 overflow-hidden rounded-md border border-slate-200 bg-white p-1.5 shadow-2xs"
        style={{ borderTop: `2.5px solid ${design.accent}` }}
      >
        <div className="h-1.5 w-5 rounded-xs bg-slate-900" />
        <div className="flex gap-0.5">
          <span
            className="h-1.5 w-2.5 rounded-xs"
            style={{ backgroundColor: design.surfaceTint }}
          />
          <span
            className="h-1.5 w-3 rounded-xs"
            style={{ backgroundColor: design.surfaceTint }}
          />
        </div>
        <div className="h-0.5 w-full rounded-xs bg-slate-200" />
        <div className="h-0.5 w-4/5 rounded-xs bg-slate-200" />
      </div>
    );
  }

  return (
    <div
      data-thumb-layout="executive"
      className="h-12 w-9.5 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-white shadow-2xs"
    >
      <div
        className="p-1.5"
        style={{
          backgroundColor: design.headerBg,
          borderBottom: `2px solid ${design.accent}`,
        }}
      >
        <div
          className="h-1 w-5 rounded-xs"
          style={{ backgroundColor: design.headerText }}
        />
        <div
          className="mt-0.5 h-0.5 w-3.5 rounded-xs"
          style={{ backgroundColor: design.accent }}
        />
      </div>
      <div className="space-y-1 p-1.5">
        <div className="h-0.5 w-full rounded-xs bg-slate-200" />
        <div className="h-0.5 w-5/6 rounded-xs bg-slate-200" />
        <div className="h-0.5 w-3/4 rounded-xs bg-slate-200" />
      </div>
    </div>
  );
};

const TemplateThumbnail = ({
  template,
  name = "",
  role = "",
  heightClass = "h-40",
  compact = false,
}) => {
  const design = resolveTemplateDesign(template);
  if (compact) {
    return <CompactThumbnail design={design} />;
  }
  const headingStyle = {
    fontFamily: FONT_STACKS[design.fontHeading] || FONT_STACKS.Inter,
  };
  const hasRealIdentity = Boolean(String(name || "").trim());

  if (design.layout === "sidebar-left") {
    return (
      <div
        data-thumb-layout="sidebar-left"
        className={`${heightClass} overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-2xs`}
        style={{ borderTop: `3px solid ${design.accent}` }}
      >
        <div className="grid h-full grid-cols-[35%_65%]">
          <div
            className="flex flex-col justify-between border-r border-slate-200/90 p-2.5"
            style={{ backgroundColor: design.surfaceTint }}
          >
            <div>
              {hasRealIdentity ? (
                <>
                  <p
                    className="truncate text-[10px] font-bold leading-tight text-slate-900"
                    style={headingStyle}
                  >
                    {name}
                  </p>
                  <p
                    className="mt-0.5 truncate text-[8.5px] font-semibold"
                    style={{ color: design.accent }}
                  >
                    {role || "Professional"}
                  </p>
                </>
              ) : (
                <>
                  <div className="h-2 w-14 rounded-xs bg-slate-800" />
                  <div
                    className="mt-1 h-1.5 w-10 rounded-xs"
                    style={{ backgroundColor: design.accent }}
                  />
                </>
              )}
              <div className="mt-2.5 space-y-1 border-t border-slate-200/80 pt-2">
                <div className="h-1 w-8 rounded-xs bg-slate-400" />
                <div className="h-1 w-full rounded-xs bg-slate-300" />
                <div className="h-1 w-4/5 rounded-xs bg-slate-300" />
              </div>
            </div>
            <div className="flex flex-wrap gap-1 pt-2">
              <span className="h-2.5 w-7 rounded-xs border border-slate-200 bg-white" />
              <span className="h-2.5 w-8 rounded-xs border border-slate-200 bg-white" />
              <span className="h-2.5 w-6 rounded-xs border border-slate-200 bg-white" />
            </div>
          </div>

          <div className="space-y-2.5 p-2.5">
            <div className="space-y-1">
              <div
                className="h-1.5 w-16 rounded-xs"
                style={{ backgroundColor: design.accent }}
              />
              <div className="h-1 w-full rounded-xs bg-slate-200" />
              <div className="h-1 w-11/12 rounded-xs bg-slate-200" />
            </div>
            <div className="space-y-1 border-t border-slate-100 pt-2">
              <div
                className="h-1.5 w-14 rounded-xs"
                style={{ backgroundColor: design.accent }}
              />
              <div className="flex items-center justify-between pt-0.5">
                <div className="h-1.5 w-16 rounded-xs bg-slate-700" />
                <div className="h-1.5 w-7 rounded-xs bg-slate-200" />
              </div>
              <div className="h-1 w-full rounded-xs bg-slate-200" />
              <div className="h-1 w-4/5 rounded-xs bg-slate-200" />
            </div>
            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between">
                <div className="h-1.5 w-14 rounded-xs bg-slate-700" />
                <div className="h-1.5 w-6 rounded-xs bg-slate-200" />
              </div>
              <div className="h-1 w-5/6 rounded-xs bg-slate-200" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (design.layout === "swiss-minimal") {
    return (
      <div
        data-thumb-layout="swiss-minimal"
        className={`${heightClass} space-y-2.5 overflow-hidden rounded-lg border border-slate-200/90 bg-white p-3 shadow-2xs`}
        style={{ borderTop: `3px solid ${design.accent}` }}
      >
        <div className="flex items-end justify-between border-b border-slate-200 pb-2">
          <div className="min-w-0">
            {hasRealIdentity ? (
              <>
                <p
                  className="truncate text-[11px] font-bold leading-tight text-slate-900"
                  style={headingStyle}
                >
                  {name}
                </p>
                <p className="truncate text-[8.5px] text-slate-500">
                  {role || "Professional"}
                </p>
              </>
            ) : (
              <>
                <div className="h-2.5 w-20 rounded-xs bg-slate-900" />
                <div className="mt-1 h-1.5 w-14 rounded-xs bg-slate-400" />
              </>
            )}
          </div>
          <div className="space-y-1">
            <div className="ml-auto h-1 w-12 rounded-xs bg-slate-300" />
            <div className="ml-auto h-1 w-9 rounded-xs bg-slate-200" />
          </div>
        </div>

        <div className="grid grid-cols-[26%_74%] gap-2">
          <div
            className="h-1.5 w-10 rounded-xs"
            style={{ backgroundColor: design.accent }}
          />
          <div className="space-y-1">
            <div className="h-1 w-full rounded-xs bg-slate-200" />
            <div className="h-1 w-5/6 rounded-xs bg-slate-200" />
          </div>
        </div>

        <div className="grid grid-cols-[26%_74%] gap-2 border-t border-slate-100 pt-2">
          <div
            className="h-1.5 w-12 rounded-xs"
            style={{ backgroundColor: design.accent }}
          />
          <div className="space-y-1">
            <div className="h-1.5 w-20 rounded-xs bg-slate-700" />
            <div className="h-1 w-full rounded-xs bg-slate-200" />
            <div className="h-1 w-3/4 rounded-xs bg-slate-200" />
          </div>
        </div>

        <div className="grid grid-cols-[26%_74%] gap-2 border-t border-slate-100 pt-2">
          <div
            className="h-1.5 w-9 rounded-xs"
            style={{ backgroundColor: design.accent }}
          />
          <div className="flex gap-1">
            <span className="h-2 w-8 rounded-xs bg-slate-100" />
            <span className="h-2 w-10 rounded-xs bg-slate-100" />
            <span className="h-2 w-7 rounded-xs bg-slate-100" />
          </div>
        </div>
      </div>
    );
  }

  if (design.layout === "editorial-split") {
    return (
      <div
        data-thumb-layout="editorial-split"
        className={`${heightClass} space-y-2.5 overflow-hidden rounded-lg border border-slate-200/90 bg-white p-3 shadow-2xs`}
        style={{ borderTop: `4px solid ${design.accent}` }}
      >
        <div className="grid grid-cols-[62%_38%] items-center border-b border-slate-200 pb-2">
          <div className="min-w-0 pr-2">
            {hasRealIdentity ? (
              <>
                <p
                  className="truncate text-[8px] font-bold uppercase tracking-wider"
                  style={{ color: design.accent }}
                >
                  {role || "Creative Lead"}
                </p>
                <p
                  className="mt-0.5 truncate text-[11px] font-extrabold text-slate-900"
                  style={headingStyle}
                >
                  {name}
                </p>
              </>
            ) : (
              <>
                <div
                  className="h-1 w-12 rounded-xs"
                  style={{ backgroundColor: design.accent }}
                />
                <div className="mt-1.5 h-2.5 w-24 rounded-xs bg-slate-900" />
              </>
            )}
          </div>
          <div
            className="space-y-1 border-l pl-2 text-right"
            style={{ borderColor: `${design.accent}45` }}
          >
            <div className="ml-auto h-1 w-12 rounded-xs bg-slate-300" />
            <div className="ml-auto h-1 w-10 rounded-xs bg-slate-200" />
          </div>
        </div>

        <div
          className="rounded-xs p-2"
          style={{
            backgroundColor: design.surfaceTint,
            borderLeft: `2.5px solid ${design.accent}`,
          }}
        >
          <div className="h-1 w-full rounded-xs bg-slate-400/50" />
          <div className="mt-1 h-1 w-4/5 rounded-xs bg-slate-400/50" />
        </div>

        <div className="space-y-1.5">
          <div
            className="h-1.5 w-16 rounded-xs bg-slate-800 pl-1.5"
            style={{ borderLeft: `2.5px solid ${design.accent}` }}
          />
          <div className="h-1 w-full rounded-xs bg-slate-200" />
          <div className="h-1 w-5/6 rounded-xs bg-slate-200" />
        </div>
      </div>
    );
  }

  if (design.layout === "classic-serif") {
    return (
      <div
        data-thumb-layout="classic-serif"
        className={`${heightClass} space-y-2.5 overflow-hidden rounded-lg border border-slate-200/90 bg-white p-3 shadow-2xs`}
        style={{ borderTop: `3px solid ${design.accent}` }}
      >
        <div
          className="border-b pb-2 text-center"
          style={{ borderColor: `${design.accent}50` }}
        >
          {hasRealIdentity ? (
            <>
              <p
                className="truncate text-[10.5px] font-bold uppercase tracking-wide text-slate-900"
                style={headingStyle}
              >
                {name}
              </p>
              <p
                className="mt-0.5 truncate text-[8px] font-semibold uppercase tracking-wider"
                style={{ color: design.accent }}
              >
                {role || "Professional"}
              </p>
            </>
          ) : (
            <>
              <div className="mx-auto h-2 w-24 rounded-xs bg-slate-900" />
              <div
                className="mx-auto mt-1 h-1 w-16 rounded-xs"
                style={{ backgroundColor: design.accent }}
              />
            </>
          )}
          <div className="mx-auto mt-1.5 h-1 w-28 rounded-xs bg-slate-300" />
        </div>

        <div className="space-y-1.5">
          <div
            className="h-1.5 w-16 rounded-xs"
            style={{ backgroundColor: design.accent }}
          />
          <div className="h-1 w-full rounded-xs bg-slate-200" />
          <div className="h-1 w-11/12 rounded-xs bg-slate-200" />
        </div>
        <div className="space-y-1.5 border-t border-slate-100 pt-1.5">
          <div
            className="h-1.5 w-14 rounded-xs"
            style={{ backgroundColor: design.accent }}
          />
          <div className="h-1 w-full rounded-xs bg-slate-200" />
          <div className="h-1 w-4/5 rounded-xs bg-slate-200" />
        </div>
      </div>
    );
  }

  if (design.layout === "tech-compact") {
    return (
      <div
        data-thumb-layout="tech-compact"
        className={`${heightClass} space-y-2.5 overflow-hidden rounded-lg border border-slate-200/90 bg-white p-3 shadow-2xs`}
        style={{ borderTop: `3.5px solid ${design.accent}` }}
      >
        <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
          <div className="min-w-0">
            {hasRealIdentity ? (
              <>
                <p
                  className="truncate text-[11px] font-bold text-slate-900"
                  style={headingStyle}
                >
                  {name}
                </p>
                <p
                  className="truncate text-[8.5px] font-semibold"
                  style={{ color: design.accent }}
                >
                  {role || "Software Engineer"}
                </p>
              </>
            ) : (
              <>
                <div className="h-2.5 w-20 rounded-xs bg-slate-900" />
                <div
                  className="mt-1 h-1.5 w-14 rounded-xs"
                  style={{ backgroundColor: design.accent }}
                />
              </>
            )}
          </div>
          <div className="h-1.5 w-16 rounded-xs bg-slate-300" />
        </div>

        <div className="flex flex-wrap gap-1">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="h-2.5 w-9 rounded-xs border"
              style={{
                backgroundColor: design.surfaceTint,
                borderColor: `${design.accent}40`,
              }}
            />
          ))}
        </div>

        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between">
            <div className="h-1.5 w-20 rounded-xs bg-slate-700" />
            <div className="h-1.5 w-8 rounded-xs bg-slate-200" />
          </div>
          <div className="h-1 w-full rounded-xs bg-slate-200" />
          <div className="h-1 w-5/6 rounded-xs bg-slate-200" />
        </div>
      </div>
    );
  }

  // Default: Executive Masthead (`executive`)
  return (
    <div
      data-thumb-layout="executive"
      className={`${heightClass} overflow-hidden rounded-lg border border-slate-200/90 bg-white shadow-2xs`}
    >
      <div
        className="px-3 py-2.5"
        style={{
          backgroundColor: design.headerBg,
          color: design.headerText,
          borderBottom: `3px solid ${design.accent}`,
        }}
      >
        {hasRealIdentity ? (
          <>
            <p className="truncate text-[11px] font-bold" style={headingStyle}>
              {name}
            </p>
            <p
              className="mt-0.5 truncate text-[8.5px] font-semibold"
              style={{ color: design.accent }}
            >
              {role || "Professional"}
            </p>
          </>
        ) : (
          <>
            <div
              className="h-2 w-24 rounded-xs"
              style={{ backgroundColor: design.headerText }}
            />
            <div
              className="mt-1.5 h-1.5 w-16 rounded-xs"
              style={{ backgroundColor: design.accent }}
            />
          </>
        )}
      </div>

      <div className="space-y-2.5 p-3">
        <div className="space-y-1">
          <div
            className="h-1.5 w-16 rounded-xs"
            style={{ backgroundColor: design.accent }}
          />
          <div className="h-1 w-full rounded-xs bg-slate-200" />
          <div className="h-1 w-5/6 rounded-xs bg-slate-200" />
        </div>
        <div className="space-y-1 border-t border-slate-100 pt-2">
          <div className="flex items-center justify-between">
            <div className="h-1.5 w-20 rounded-xs bg-slate-700" />
            <div className="h-1.5 w-8 rounded-xs bg-slate-200" />
          </div>
          <div className="h-1 w-full rounded-xs bg-slate-200" />
          <div className="h-1 w-4/5 rounded-xs bg-slate-200" />
        </div>
      </div>
    </div>
  );
};

export default TemplateThumbnail;
