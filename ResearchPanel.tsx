import { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { scenarios } from "./data";

const widgetHints = scenarios.map((name) => name.replace(" · ", ", "));
const detailHints = ["Раздельные блоки", "Объединённый график"];
type Hint = { anchor: HTMLButtonElement; text: string };

function PanelTooltip({ hint, id }: { hint: Hint; id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tooltip = ref.current!;
    const position = () => {
      const anchor = hint.anchor.getBoundingClientRect();
      const { width, height } = tooltip.getBoundingClientRect();
      const viewport = document.documentElement;
      const gap = 8;
      const right = anchor.right + gap;
      const left = right + width <= viewport.clientWidth - gap
        ? right : anchor.left - gap - width;
      const top = anchor.top + (anchor.height - height) / 2;
      tooltip.style.left = Math.max(gap, Math.min(left, viewport.clientWidth - width - gap)) + "px";
      tooltip.style.top = Math.max(gap, Math.min(top, viewport.clientHeight - height - gap)) + "px";
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(tooltip);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [hint]);
  return createPortal(
    <div ref={ref} className="panel-tooltip" id={id} role="tooltip">{hint.text}</div>,
    document.body,
  );
}

export function ResearchPanel({ scenario, combined, onScenario, onDetail }: {
  scenario: number;
  combined: boolean;
  onScenario: (index: number) => void;
  onDetail: (combined: boolean) => void;
}) {
  const [hint, setHint] = useState<Hint | null>(null);
  const tooltipId = useId();
  const groups = [
    { title: "Состояние виджета", hints: widgetHints, selected: scenario, select: onScenario },
    { title: "Детальная форма", hints: detailHints, selected: Number(combined), select: (i: number) => onDetail(i === 1) },
  ];
  function hideHint(anchor: HTMLButtonElement) {
    setHint((current) => current?.anchor === anchor ? null : current);
  }
  return (
    <aside aria-label="Управление прототипом">
      <b className="panel-title">Управление прототипом</b>
      {groups.map(({ title, hints, selected, select }) => (
        <fieldset key={title}>
          <legend>{title}</legend>
          {hints.map((text, i) => {
            const letter = "ABCDE"[i];
            const showHint = (e: { currentTarget: HTMLButtonElement }) =>
              setHint({ anchor: e.currentTarget, text });
            return (
              <div className="panel-option" key={letter}>
                <button className="panel-choice" aria-pressed={selected === i} onClick={() => select(i)}>
                  {letter}
                </button>
                <button
                  className="panel-info"
                  aria-label={`Подсказка для ${letter}`}
                  aria-describedby={hint?.text === text ? tooltipId : undefined}
                  onPointerEnter={showHint}
                  onPointerLeave={(e) => hideHint(e.currentTarget)}
                  onFocus={showHint}
                  onBlur={(e) => hideHint(e.currentTarget)}
                  onClick={showHint}
                  onKeyDown={(e) => { if (e.key === "Escape") hideHint(e.currentTarget); }}
                >
                  <img src="./assets/research-information.svg" alt="" />
                </button>
              </div>
            );
          })}
        </fieldset>
      ))}
      {hint && <PanelTooltip id={tooltipId} hint={hint} />}
    </aside>
  );
}
