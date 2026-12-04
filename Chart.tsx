import { useState, useEffect, useRef } from "react";
import { fmt, Point, months, Period } from "./data";
import { Badge } from "./Badge";
export function Empty({ error = false }: { error?: boolean }) {
  return (
    <div className="empty">
      <div
        aria-hidden="true"
        className={"emptyart " + (error ? "error" : "question")}
      >
        <i />
      </div>
      <h3>{error ? "Что-то пошло не так" : "Недостаточно данных"}</h3>
      {error && (
        <p>
          Попробуйте обновить или зайдите
          <br />
          чуть позже
        </p>
      )}
    </div>
  );
}
function Calendar({
  value,
  choose,
  min,
  max,
}: {
  value: string;
  choose: (v: string) => void;
  min?: string;
  max?: string;
}) {
  const [month, set] = useState(new Date(value + "T12:00:00"));
  const y = month.getFullYear(),
    m = month.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7;
  return (
    <div className="calendar pop" role="dialog" aria-label="Календарь">
      <div className="cal-head">
        <button
          aria-label="Предыдущий месяц"
          onClick={() => set(new Date(y, m - 1, 1))}
        >
          ‹
        </button>
        <b>
          {month.toLocaleDateString("ru", { month: "long", year: "numeric" })}
        </b>
        <button
          aria-label="Следующий месяц"
          onClick={() => set(new Date(y, m + 1, 1))}
        >
          ›
        </button>
      </div>
      <div className="days">
        {"Пн Вт Ср Чт Пт Сб Вс".split(" ").map((s) => (
          <small key={s}>{s}</small>
        ))}
        {Array.from({ length: first }, (_, i) => (
          <i key={"p" + i} />
        ))}
        {Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => {
          const d = [
            y,
            String(m + 1).padStart(2, "0"),
            String(i + 1).padStart(2, "0"),
          ].join("-");
          return (
            <button
              key={d}
              aria-label={fmt(d)}
              disabled={!!((min && d < min) || (max && d > max))}
              className={d === value ? "sel" : ""}
              onClick={() => choose(d)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
export function DateRange({
  value,
  change,
}: {
  value: Period;
  change: (v: Period) => void;
}) {
  const [field, setField] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setField(null);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setField(null);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <div ref={ref} className="datepair">
      {value.map((date, i) => (
        <div className="datewrap" key={i}>
          <button
            className="date"
            aria-label={i ? "Конец периода" : "Начало периода"}
            aria-expanded={field === i}
            onClick={() => setField(field === i ? null : i)}
          >
            <img src="./assets/calendar.svg" alt="" />
            {fmt(date)}
          </button>
          {field === i && (
            <Calendar
              value={date}
              min={i ? value[0] : undefined}
              max={i ? undefined : value[1]}
              choose={(date) => {
                change(i ? [value[0], date] : [date, value[1]]);
                setField(null);
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
type Grain = "День" | "Месяц";
const grains: Grain[] = ["День", "Месяц"];
function aggregate(points: Point[], grain: Grain) {
  const bins = new Map<string, Point[]>();
  for (const point of points) {
    const key = grain === "Месяц" ? point.date.slice(0, 7) : point.date;
    const bin = bins.get(key);
    if (bin) bin.push(point);
    else bins.set(key, [point]);
  }
  return Array.from(bins.values(), (group) => {
    const sum = group.reduce((total, point) => total + point.value, 0);
    return {
      first: group[0].date,
      average: sum / group.length,
      value: Math.round((sum * 10) / group.length) / 10,
      discount: group[0].discount,
    };
  });
}
type Bins = ReturnType<typeof aggregate>;
function Plot({
  bins,
  combined,
  showDiscount,
  grain,
}: {
  bins: Bins;
  combined: boolean;
  showDiscount: boolean;
  grain: Grain;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const left = 44,
    right = combined ? 1020 : 1040,
    top = 20,
    bottom = 288,
    width = right - left;
  const cell = width / bins.length,
    groups = combined || bins.length === 1;
  const x = (i: number) =>
    groups ? left + cell * (i + 0.5) : left + (width * i) / (bins.length - 1);
  const low = Math.min(
    70,
    Math.floor(Math.min(...bins.map((p) => p.value)) / 10) * 10,
  );
  const y = (value: number) =>
    bottom - ((value - low) * (bottom - top)) / (100 - low);
  const dy = (value: number) => bottom - (value / 20) * (bottom - top);
  const selected = hover === null ? undefined : bins[hover];
  const monthlyStatus = combined && grain === "Месяц";
  // Keep the displayed percentage below the threshold when rounding would show 90%.
  const tooltipValue = monthlyStatus && selected?.value === 90 && selected.average < 90
    ? selected.average.toLocaleString("ru", { maximumFractionDigits: 2 })
    : selected?.value;
  const ticks =
    grain === "Месяц"
      ? bins.map((_, i) => i)
      : [
          ...new Set([
            0,
            Math.round((bins.length - 1) / 3),
            Math.round((2 * (bins.length - 1)) / 3),
            bins.length - 1,
          ]),
        ];
  const month = (date: string) => months[Number(date.slice(5, 7)) - 1];
  const title = (p: Bins[number]) =>
    grain === "Месяц"
      ? month(p.first) + " " + p.first.slice(0, 4)
      : new Intl.DateTimeFormat("ru", { day: "numeric", month: "short", year: "numeric" })
          .format(new Date(p.first + "T12:00:00")).replace(/ г\.$/, "");
  const line = bins
    .map((p, i) => {
      if (!i) return "M" + x(i) + " " + y(p.value);
      if (combined) return "L" + x(i) + " " + y(p.value);
      const mid = (x(i - 1) + x(i)) / 2;
      return (
        "C" +
        mid +
        " " +
        y(bins[i - 1].value) +
        " " +
        mid +
        " " +
        y(p.value) +
        " " +
        x(i) +
        " " +
        y(p.value)
      );
    })
    .join(" ");
  return (
    <div className="plot" onMouseLeave={() => setHover(null)}>
      {combined && (
        <div className="axis-titles">
          <span>Полнота контента, %</span>
          {showDiscount && <span>Скидка, %</span>}
        </div>
      )}
      <svg
        viewBox="0 0 1064 336"
        role="img"
        aria-label="График полноты контента"
        tabIndex={0}
        onBlur={() => setHover(null)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setHover(null);
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            setHover(
              Math.min(
                bins.length - 1,
                Math.max(0, (hover ?? -1) + (e.key === "ArrowRight" ? 1 : -1)),
              ),
            );
          }
        }}
        onMouseMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - b.left) / b.width) * 1064;
          if (px < left || px > right) {
            setHover(null);
            return;
          }
          const fraction = (px - left) / width;
          setHover(
            Math.min(
              bins.length - 1,
              groups
                ? Math.floor(fraction * bins.length)
                : Math.round(fraction * (bins.length - 1)),
            ),
          );
        }}
      >
        {Array.from(
          { length: (100 - low) / 10 + 1 },
          (_, i) => 100 - i * 10,
        ).map((v) => (
          <g key={v}>
            <text x={left - 8} y={y(v) + 4} textAnchor="end">
              {v}%
            </text>
            <line x1={left} x2={right} y1={y(v)} y2={y(v)} stroke="#c9d1e5" />
          </g>
        ))}
        {showDiscount && (
          <g data-series="discount">
            {bins.map((p, i) => (
              <rect
                key={p.first}
                x={x(i) - cell * 0.2}
                y={dy(p.discount)}
                width={cell * 0.4}
                height={bottom - dy(p.discount)}
                fill="#d6d6fd"
              />
            ))}
            {[0, 5, 10, 15, 20].map((v) => (
              <text
                key={v}
                x={1064}
                y={dy(v) + 4}
                textAnchor="end"
                style={{ fill: "#8729ff" }}
              >
                {v}%
              </text>
            ))}
          </g>
        )}
        <line
          x1={left}
          x2={right}
          y1={y(90)}
          y2={y(90)}
          stroke="#384465"
          strokeDasharray="6 4"
        />
        <path d={line} fill="none" stroke="#0468ff" strokeWidth="2" />
        {(bins.length === 1 || (combined && grain === "Месяц")) &&
          bins.map((p, i) => (
            <circle
              key={p.first}
              cx={x(i)}
              cy={y(p.value)}
              r="3"
              fill="#0468ff"
            />
          ))}
        {ticks.map((i) => (
          <text key={i} x={x(i)} y={bottom + 22} textAnchor="middle">
            {grain === "Месяц"
              ? month(bins[i].first)
              : fmt(bins[i].first).slice(0, 5)}
          </text>
        ))}
        {selected && hover !== null && (
          <g>
            <line
              x1={x(hover)}
              x2={x(hover)}
              y1={top}
              y2={bottom}
              stroke="#63718b"
              strokeDasharray="5 4"
            />
            <circle
              cx={x(hover)}
              cy={y(selected.value)}
              r="4"
              fill="#0468ff"
              stroke="white"
            />
          </g>
        )}
      </svg>
      {selected && hover !== null && (
        <div
          className="charttip"
          role="tooltip"
          style={{
            left:
              `clamp(0px, calc(${x(hover) / 10.64}% + ${combined ? 16 : 10}px), calc(100% - 250px))`,
            top: combined ? "33.3333%" : "27.9762%",
          }}
        >
          <b>{title(selected)}</b>
          {showDiscount && (
            <div>
              Действующая скидка<b>{selected.discount}%</b>
            </div>
          )}
          <div>
            {grain === "День" ? "Полнота контента" : "Средняя полнота"}
            <b>{tooltipValue}%</b>
          </div>
          {monthlyStatus && <Badge v={selected.average} />}
        </div>
      )}
    </div>
  );
}
export function Chart({
  daily,
  combined,
}: {
  daily: Point[];
  combined: boolean;
}) {
  const [range, setRange] = useState<Period>(
    combined ? ["2026-04-01", "2026-10-31"] : ["2026-10-01", "2026-10-31"],
  );
  const [grain, setGrain] = useState<Grain>(combined ? "Месяц" : "День");
  const [visible, setVisible] = useState(true);
  const showDiscount = combined && visible;
  const bins = aggregate(
    daily.filter((p) => p.date >= range[0] && p.date <= range[1]),
    grain,
  );
  return (
    <section className={combined ? "chart combined" : "chart"}>
      <h2>
        {combined
          ? "Динамика полноты контента и скидки"
          : "Динамика полноты контента"}
      </h2>
      <label>Период</label>
      <div className="row controls">
        <DateRange value={range} change={setRange} />
        {grains.map(
          (v) => (
            <button
              key={v}
              aria-pressed={grain === v}
              className={"chip " + (grain === v ? "sel" : "")}
              onClick={() => setGrain(v)}
            >
              {v}
            </button>
          ),
        )}
        {combined && (
          <button
            aria-pressed={visible}
            className={"chip show-discount " + (visible ? "sel" : "")}
            onClick={() => setVisible(!visible)}
          >
            Показать скидку
          </button>
        )}
      </div>
      {bins.length ? (
        <>
          <div className="legend">
            <i />
            Полнота контента <em />
            {combined ? "Порог действия скидки — 90%" : "Порог программы — 90%"}
            {showDiscount && (
              <span className="discount-legend">Действующая скидка</span>
            )}
          </div>
          <Plot
            key={grain + range.join()}
            bins={bins}
            grain={grain}
            combined={combined}
            showDiscount={showDiscount}
          />
        </>
      ) : (
        <Empty />
      )}
    </section>
  );
}
