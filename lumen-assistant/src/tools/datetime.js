function getDateTimeNow(locale = "es-UY") {
  const now = new Date();
  const date = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  }).format(now);
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);

  return {
    ok: true,
    message: `Hoy es ${date} y son las ${time}.`,
    data: { iso: now.toISOString(), date, time }
  };
}

module.exports = { getDateTimeNow };
