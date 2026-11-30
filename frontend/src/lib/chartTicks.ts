/**
 * X axis ticks for long date ranges: one per month, on the first date that has data,
 * so a month label never repeats. Dates must be ISO strings in ascending order.
 *
 * The first month is skipped: it usually starts partway through and its label would
 * sit on the Y axis. With more months than `maxTicks`, only every second (third, ...)
 * month gets a tick so the labels don't crowd each other.
 */
export function getMonthTicks(dates: string[], maxTicks = 12): string[] {
  const firstMonth = dates[0]?.slice(0, 7);
  const seen = new Set<string>();
  const ticks = dates.filter((date) => {
    const month = date.slice(0, 7);
    if (month === firstMonth || seen.has(month)) return false;
    seen.add(month);
    return true;
  });

  const step = Math.ceil(ticks.length / maxTicks);
  return step > 1 ? ticks.filter((_, index) => index % step === 0) : ticks;
}
