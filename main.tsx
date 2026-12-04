import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { fixtures, scenarios, regions, months, status, Period } from "./data";
import { Chart, Empty, DateRange } from "./Chart";
import "./style.css";
const asset = (n: string) => "./assets/" + n;

function Region({
  value,
  select,
}: {
  value: string;
  select: (s: string) => void;
}) {
  const [open, set] = useState(false),
    [q, Q] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) set(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return (
    <div className="region" ref={ref}>
      <input
        role="combobox"
        aria-label="Регион"
        aria-expanded={open}
        placeholder="Выберите регион"
        value={open ? q : value}
        onClick={() => {
          if (!open) {
            Q("");
            set(true);
          }
        }}
        onChange={(e) => {
          Q(e.target.value);
          set(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") set(false);
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (open) ref.current?.querySelector("button")?.focus();
            else {
              Q("");
              set(true);
            }
          }
        }}
      />
      {open && (
        <div
          className="options pop"
          role="listbox"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              set(false);
              ref.current?.querySelector("input")?.focus();
            }
          }}
        >
          {regions
            .filter((r) => r.toLowerCase().includes(q.toLowerCase()))
            .map((r) => (
              <button
                role="option"
                aria-selected={r === value}
                key={r}
                onClick={() => {
                  select(r);
                  set(false);
                }}
              >
                {r}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}
const menu = [
  "Главная",
  "Объявления",
  "Зарабатывайте с Циан",
  "Уведомления",
  "Отзывы|9+",
  "Вопросы|4",
  "Отчёты",
  " Аналитика",
  " Выгрузки ↗",
  " Звонки и чаты",
  "Аукцион по звонкам",
  " Эффективность",
  " Баллы Аукциона",
  "Циан.Аудитория",
  "Спецпредложения",
  " Статистика",
  "Записи на просмотр",
  "Доска задач",
  "Жалобы|120",
  "Полнота контента",
  "Профиль",
  " Мой тариф",
  " Мои подписки ↗",
];
function Sidebar({
  detail,
  go,
}: {
  detail: boolean;
  go: (detail: boolean) => void;
}) {
  return (
    <nav>
      {menu.map((item) => {
        const [name, badge] = item.split("|");
        const active = name === (detail ? "Полнота контента" : "Главная");
        const label = (
          <>
            {name.replace(" ↗", "")}
            {name.endsWith(" ↗") && <img className="external" src={asset("imgIconsAction16ArrowUpRight.svg")} alt="" />}
            {detail && name === "Полнота контента" && <span className="new">Новое</span>}
            {badge && (
              <span className={badge === "Новое" ? "new" : "counter"}>
                {badge}
              </span>
            )}
          </>
        );
        return name === "Главная" || name === "Полнота контента" ? (
          <button
            key={name}
            className={active ? "active" : ""}
            onClick={() => go(name !== "Главная")}
          >
            {label}
          </button>
        ) : (
          <div key={name} className={[
              name.startsWith(" ") ? "sub" : "",
              ["Отчёты", " Звонки и чаты", "Аукцион по звонкам", " Эффективность", " Баллы Аукциона", "Профиль"].includes(name) ? "grouped" : "",
            ].join(" ")}>
            {label}
          </div>
        );
      })}
      <hr />
      {["Настройки", "Поддержка", "Выйти"].map((v, i) => (
        <div className="navend" key={v}>
          <img src={asset("imgIcon" + (i + 1) + ".svg")} alt="" />
          {v}
        </div>
      ))}
    </nav>
  );
}
function StaticCard({
  title,
  sub,
  children,
  action,
}: {
  title: string;
  sub?: string;
  children: React.ReactNode;
  action?: string;
}) {
  return (
    <article className="card">
      <h3>{title}</h3>
      {sub && <small>{sub}</small>}
      <div className="cardbody">{children}</div>
      {action && <span className="outline">{action}</span>}
    </article>
  );
}
function Secondary() {
  return (
    <div className="secondary">
      {[
        [
          "Доска задач",
          "Открыть доску",
          ["Отправлено", "18"],
          ["В работе", "5"],
          ["Нужно уточнить", "1"],
        ],
        [
          "Мои претензии",
          "Посмотреть отчёт",
          ["На рассмотрении", "12"],
          ["Рассмотрено", "99+"],
        ],
      ].map(([title, action, ...rows]) => (
        <StaticCard
          title={String(title)}
          action={String(action)}
          key={String(title)}
        >
          {rows.map(([v, n]) => (
            <div className="statrow" key={v}>
              {v}
              <b
                style={{
                  background: ["12", "1"].includes(n)
                    ? "#ff8514"
                    : n === "18"
                      ? "#7683a0"
                      : "#0468ff",
                }}
              >
                {n}
              </b>
            </div>
          ))}
        </StaticCard>
      ))}
      <StaticCard title="Отзывы и вопросы">
        <div className="ratings">
          <div>
            <strong>4,0</strong>
            <div>
              {[0, 1, 2, 3, 4].map((i) => (
                <img
                  key={i}
                  width="14"
                  src={asset(
                    i === 4
                      ? "imgIconsToggle12StarOn1.svg"
                      : "imgIconsToggle12StarOn.svg",
                  )}
                  alt=""
                />
              ))}
            </div>
            20 отзывов
          </div>
          {["Новые отзывы", "Новые вопросы"].map((v, i) => (
            <div key={v}>
              <b>{i ? 1 : 7}</b>
              {v}
              <span>Ответить</span>
            </div>
          ))}
        </div>
      </StaticCard>
      <StaticCard
        title="Мои телефоны"
        sub={"Добавьте ваши номера, чтобы дозвониться\nклиентам"}
        action="Добавить телефон"
      >
        <b>5</b> номеров в списке
      </StaticCard>
    </div>
  );
}
type Model = ReturnType<typeof fixtures>;

function Widget({
  data,
  region,
  open,
}: {
  data: Model;
  region: React.ReactNode;
  open: () => void;
}) {
  let forecast =
    "Если средняя полнота за месяц будет от 90%, в следующем будет скидка " +
    data.next +
    "%";
  if (data.current < 90)
    forecast =
      data.discount === 0
        ? "Повысьте среднюю полноту до 90%, чтобы получить скидку 5% в декабре"
        : "Если средняя полнота за месяц будет ниже 90%, в декабре скидки не будет";
  else if (data.discount === 20)
    forecast =
      "Поддерживайте среднюю полноту от 90%, чтобы сохранить скидку 20% в декабре";
  else if (!data.discount)
    forecast =
      "Если средняя полнота за месяц будет от 90%, скидка в декабре составит 5%";
  return (
    <article className="card widget">
      <h3>
        Скидка за полноту контента{" "}
        <span className="info">
          <button aria-label="О скидке">
            <img src={asset("imgIconsFunctional12Information.svg")} alt="" />
          </button>
          <span role="tooltip">
            Скидка зависит от средней полноты контента за месяц во всех ЛК
            застройщика в выбранном регионе
            <br />
            <br />
            При полноте от 90% скидка растёт каждый месяц: 5%, 10%, 15%, до 20%.
            <br />
            <br />
            Если полнота ниже 90%, отсчёт месяцев начинается заново.
          </span>
        </span>
      </h3>
      <small>На ноябрь по итогам октября</small>
      <div className="amountrow">
        <strong>{data.discount}%</strong>
        {region}
      </div>
      <div className="progress">
        <p>Средняя полнота за ноябрь</p>
        <div>
          {data.current}% <small>Цель 90%</small>
        </div>
        <div className="track">
          <i
            style={{
              width: data.current + "%",
              background: data.current >= 90 ? "#29a000" : "#ff8512",
            }}
          />
        </div>
        <p>{forecast}</p>
      </div>
      <button className="outline" onClick={open}>
        Проверить полноту контента
      </button>
    </article>
  );
}
function Home({ widget }: { widget: React.ReactNode }) {
  return (
    <>
      <div className="intro">Показываем информацию по всем вашим ЖК</div>
      <div className="primary">
        <StaticCard
          title="Траты на звонки и чаты"
          sub="Данные указаны за текущий месяц"
          action="Посмотреть отчёт"
        >
          <strong>1 480 000 ₽</strong>
          <div>Общая сумма</div>
          <div className="costbar" />
          <div className="costs">
            <div>
              <b>950 000 ₽</b>
              <p>
                <i /> Звонки
              </p>
            </div>
            <div>
              <b>530 000 ₽</b>
              <p>
                <i /> Чаты
              </p>
            </div>
          </div>
        </StaticCard>
        <StaticCard
          title="Количество платных звонков и чатов"
          sub="Данные указаны за текущий месяц"
          action="Посмотреть аналитику"
        >
          <div className="row">
            <strong>3 900</strong>
            <span className="calls-input">Звонки и чаты<img src={asset("imgIconRight.svg")} alt="" /></span>
          </div>
          <div className="staticplot">
            <img src={asset("imgLines.svg")} alt="" />
            <img src={asset("imgLines1.svg")} alt="" />
            <img className="plot-point start" src={asset("imgPointsStart.svg")} alt="" />
            <img className="plot-point end" src={asset("imgPointsStart1.svg")} alt="" />
            <small>600</small>
            <small>480</small>
          </div>
        </StaticCard>
        {widget}
      </div>
      <Secondary />
    </>
  );
}
function Badge({ v }: { v: number }) {
  return <span className={"badge " + (v < 90 ? "low" : "")}>{status(v)}</span>;
}
function DiscountHelp({ open }: { open: () => void }) {
  return (
    <button className="link helps" onClick={open}>
      <img alt="" src={asset("help.svg")} />Как работает скидка
    </button>
  );
}
function Detail({
  data,
  region,
  combined,
  back,
  modal,
}: {
  data: Model;
  region: React.ReactNode;
  combined: boolean;
  back: () => void;
  modal: () => void;
}) {
  const [year, Y] = useState(2026);

  return (
    <>
      <section className="summary">
        <button className="return-list link" onClick={back}>
          <img alt="" src={asset("arrow-left.svg")} />К списку регионов
        </button>
        <div className="toolbar">
          {region}
          <small>Обновлено 17.11.2026 в 10:00 по Мск</small>
          <DiscountHelp open={modal} />
        </div>
        <div className="metrics">
          <div>
            <h3>Действующая скидка</h3>
            <p>На ноябрь по итогам октября</p>
            <strong>{data.discount}%</strong>
            <div>{streakLabel(data.history[0].streak)}</div>
          </div>
          <div>
            <h3>Средняя полнота</h3>
            <p>С 1 по 17 ноября</p>
            <div>
              <strong>{data.current}%</strong> <Badge v={data.current} />
            </div>
            <p>Порог программы — 90%</p>
          </div>
          <div>
            <h3>Скидка в декабре</h3>
            <p>По итогам ноября</p>
            <strong className="blue">{data.next}%</strong>
            <div>
              {data.next
                ? "Если средняя полнота за месяц будет от 90%"
                : data.discount
                  ? "Если средняя полнота за месяц будет ниже 90%"
                  : "Повысьте полноту до 90%, чтобы получить 5%"}
            </div>
          </div>
        </div>
      </section>
      <Chart key={String(combined)} daily={data.daily} combined={combined} />
      {!combined && (
        <section>
          <h2>История полноты и скидки</h2>
          <div className="row">
            {[2025, 2026].map((v) => (
              <button
                className={"chip " + (year === v ? "sel" : "")}
                key={v}
                onClick={() => Y(v)}
              >
                {v}
              </button>
            ))}
          </div>
          {year === 2025 ? (
            <Empty />
          ) : (
            <table>
              <thead>
                <tr>
                  {[
                    "Расчётный месяц",
                    "Средняя полнота",
                    "Условие",
                    "Скидка",
                    "Месяц действия",
                  ].map((v) => (
                    <th key={v}>{v}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.history.map((r) => (
                  <tr key={r.month}>
                    <td>{months[r.month - 1]}</td>
                    <td>{r.avg}%</td>
                    <td>
                      <Badge v={r.avg} />
                    </td>
                    <td>{r.discount}%</td>
                    <td>{months[r.month]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </>
  );
}
function Modal({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      aria-label="Как работает скидка"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button aria-label="Закрыть" className="cross" onClick={close}>
        <img alt="" src={asset("close.svg")} />
      </button>
      <img
        className="art"
        src={asset("steps.png")}
        alt="5%, 10%, 15%, затем 20% с четвёртого месяца"
      />
      <div className="modaltext">
        <h1>Как работает скидка за полноту контента</h1>
        <p>
          Полнота контента — это соответствие количества квартир на Циане
          количеству квартир в вашем главном источнике. Его вы определяете
          сами вместе с менеджером — например, таким источником может быть
          сайт застройщика.
        </p>
        <p>
          Если на Циане есть все квартиры из главного источника, включая
          забронированные, полнота контента будет 100%. Скидка даётся
          за полноту от 90%. Чем дольше вы удерживаете этот уровень, тем
          выше скидка: 5% — за первый месяц, 10% — за второй, 15% —
          за третий, 20% — за четвёртый и следующие месяцы.
        </p>
        <b>Как рассчитывается полнота</b>
        <p>
          Каждый день сравниваем количество ваших объявлений на Циане
          с главным источником. В конце месяца рассчитываем среднюю полноту,
          при этом учитываем все личные кабинеты в выбранном регионе:
          кабинет с высокой полнотой контента может вытянуть отстающие
          кабинеты — и наоборот.
        </p>
        <b>Как сохранить скидку</b>
        <p>
          Полнота ниже 90% в отдельный день не лишает скидки — главное,
          держать среднюю полноту в месяц на уровне 90%. Если средняя
          полнота за месяц падает ниже 90%, в следующем месяце скидки
          не будет, а отсчёт месяцев начнётся заново.
        </p>
        <button className="confirm" onClick={close}>
          Понятно
        </button>
      </div>
    </dialog>
  );
}
function streakLabel(n: number) {
  if (!n) return "Условие не выполнено в октябре";
  return (
    "Условие выполнено " +
    n +
    " " +
    (n === 1 ? "месяц" : n < 5 ? "месяца" : "месяцев") +
    " подряд"
  );
}
function RegionList({
  scenario,
  more,
  modal,
  range,
  change,
}: {
  scenario: number;
  more: (r: string) => void;
  modal: () => void;
  range: Period;
  change: (v: Period) => void;
}) {
  const isNovember = range[0] === "2026-11-01" && range[1] === "2026-11-17";
  return (
    <section className="region-list">
      <div className="list-title">
        <h2>
          {isNovember
            ? "Средняя полнота за ноябрь"
            : "Средняя полнота за период"}
        </h2>
        <DiscountHelp open={modal} />
      </div>
      <p>
        Следите за полнотой размещения объявлений на Циане
        <br />и размером скидки за полноту контента.
      </p>
      <label>Период</label>
      <DateRange value={range} change={change} />
      <table>
        <thead>
          <tr>
            {[
              "Регион",
              "Средняя полнота",
              "Условие",
              "Действующая скидка",
              "",
            ].map((v) => (
              <th key={v}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {regions.map((region) => {
            const data = fixtures(scenario, region),
              points = data.daily.filter(
                (p) => p.date >= range[0] && p.date <= range[1],
              );
            const avg = points.length
              ? points.reduce((sum, p) => sum + p.value, 0) / points.length
              : null;
            const percent =
              avg === null
                ? "—"
                : Number(avg.toFixed(3)).toLocaleString("ru") + "%";
            const last = points.at(-1);
            return (
              <tr key={region}>
                <th scope="row">{region}</th>
                <td>{percent}</td>
                <td>{avg === null ? "—" : <Badge v={avg} />}</td>
                <td>{last ? last.discount + "%" : "—"}</td>
                <td>
                  <button
                    className="more"
                    aria-label={"Подробнее — " + region}
                    onClick={() => more(region)}
                  >
                    Подробнее
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
type Page = "home" | "regions" | "detail";
function getPage(): Page {
  const hash = window.location.hash.slice(1);
  return hash === "regions" || hash === "detail" ? hash : "home";
}
function App() {
  const [scenario, setScenario] = useState(0),
    [region, setRegion] = useState(regions[0]),
    [page, setPage] = useState<Page>(getPage),
    [combined, setCombined] = useState(false),
    [modal, setModal] = useState(false);
  const [range, setRange] = useState<Period>(["2026-11-01", "2026-11-17"]);
  useEffect(() => {
    const back = () => {
      setPage(getPage());
      setModal(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  function go(target: Page) {
    setModal(false);
    if (page !== target) window.history.pushState(null, "", "#" + target);
    setPage(target);
    window.scrollTo(0, 0);
  }
  const data = fixtures(scenario, region);
  const selector = (
    <Region key={page} value={region} select={setRegion} />
  );
  return (
    <div className="layout research">
      <div className="product">
        <header>
          <img className="logo" src={asset("imgLogoCianNew.svg")} alt="Циан" />
          <b>Циан для профи</b>
          <img className="avatar" src={asset("imgWithoutPhoto.png")} alt="" />
        </header>
        <div className="body">
          <Sidebar
            detail={page !== "home"}
            go={(detail) => go(detail ? "regions" : "home")}
          />
          <main>
            {page === "home" ? (
              <Home
                widget={
                  <Widget
                    data={data}
                    region={selector}
                    open={() => go("detail")}
                  />
                }
              />
            ) : page === "regions" ? (
              <RegionList
                scenario={scenario}
                modal={() => setModal(true)}
                range={range}
                change={setRange}
                more={(r) => {
                  setRegion(r);
                  go("detail");
                }}
              />
            ) : (
              <Detail
                data={data}
                region={selector}
                combined={combined}
                back={() => go("regions")}
                modal={() => setModal(true)}
              />
            )}
          </main>
        </div>
      </div>
      <aside aria-label="Управление прототипом">
        <b className="panel-title">Управление прототипом</b>
        <fieldset>
          <legend>Состояние виджета</legend>
          {scenarios.map((v, i) => (
            <button
              key={v}
              aria-pressed={i === scenario}
              onClick={() => {
                setScenario(i);
                setRegion(regions[0]);
                setModal(false);
              }}
            >
              {i + 1}. {v}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>Детальная форма</legend>
          {["А. Раздельные блоки", "Б. Объединённый график"].map((v, i) => (
            <button
              key={v}
              aria-pressed={combined === !!i}
              onClick={() => setCombined(!!i)}
            >
              {v}
            </button>
          ))}
        </fieldset>
      </aside>
      {modal && <Modal close={() => setModal(false)} />}
    </div>
  );
}
createRoot(document.querySelector("#root")!).render(<App />);
