export const scenarios = [
  "Условие выполняется",
  "Полнота ниже порога",
  "Скидки нет · ниже 90%",
  "Скидки нет · от 90%",
  "Максимальная скидка",
];
export const regions = [
  "Москва",
  "Санкт-Петербург",
  "Мурманская область",
  "Ханты-Мансийская АО",
  "Калининградская область",
  "Свердловская область",
  "Тамбовская область",
];
export const months = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];
export const status = (value: number) =>
  value >= 90 ? "Хватает для скидки" : "Не хватает для скидки";
export const fmt = (s: string) => s.split("-").reverse().join(".");
export type Point = { date: string; value: number; discount: number };
export type Period = [string, string];

// Rows represent April–November. November is a partial month ending on the 17th.
// Historical fixtures for other regions reproduce the November snapshot in Figma.
const otherRegions = [
  [96, 95, 94, 95, 84, 86, 94, 82],
  [85, 88, 86, 84, 82, 78, 79, 76],
  [90, 92, 84, 91, 85, 88, 87, 93],
  [90, 94, 96, 95, 96, 98, 97, 98],
  [90, 94, 95, 83, 91, 94, 96, 90],
  [94, 95, 82, 92, 93, 94, 95, 87],
];
// Deviations from the October mean reproduce the daily curve in the research screens.
const octoberCurve = [0, 1, 0, -1, 0, 2, 1.5, -1, -1.5, -3, -1, 0, 1, 2, 0, -0.5, -2, -1, 1, 2, 1.5, 0, -1, -2, -0.5, 0, 2, 1.5, 0, -1, 0];
function dailyPoints(month: number, avg: number, discount: number, moscow: boolean): Point[] {
  const count = month === 11 ? 17 : new Date(2026, month, 0).getDate();
  const half = Math.floor(count / 2);
  return Array.from({ length: count }, (_, i) => {
    const day = i + 1;
    const mirrored = Math.min(day, count + 1 - day);
    const delta = Math.round(
      Math.min(3, 100 - avg) * Math.sin(mirrored * 1.32),
    );
    return {
      date: [
        "2026",
        String(month).padStart(2, "0"),
        String(day).padStart(2, "0"),
      ].join("-"),
      value: avg + (month === 10 && moscow ? octoberCurve[i] : day <= half ? delta : day > count - half ? -delta : 0),
      discount,
    };
  });
}
export function fixtures(scenario: number, region: string) {
  const regionIndex = regions.indexOf(region);
  const means =
    regionIndex > 0
      ? otherRegions[regionIndex - 1]
      : [
          96,
          98,
          94,
          95,
          scenario === 4 ? 95 : 84,
          92,
          [2, 3].includes(scenario) ? 80 : 96,
          [1, 2].includes(scenario) ? 82 : 94,
        ];
  let streak = 0,
    effective = 0;
  const daily: Point[] = [];
  const timeline = means.map((average, index) => {
    const month = index + 4;
    const days = dailyPoints(month, average, effective, regionIndex === 0);
    daily.push(...days);
    const avg = days.reduce((sum, p) => sum + p.value, 0) / days.length;
    streak = avg >= 90 ? streak + 1 : 0;
    const earned = 5 * Math.min(4, streak);
    const entry = { month, avg, discount: earned, effective, streak };
    effective = earned;
    return entry;
  });
  const nov = timeline[timeline.length - 1];
  return {
    current: nov.avg,
    discount: nov.effective,
    next: nov.discount,
    history: timeline.slice(0, -1).reverse(),
    daily,
  };
}
