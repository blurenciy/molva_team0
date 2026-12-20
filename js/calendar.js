(function () {
  const data = window.MOLVA_DATA;
  const grid = document.querySelector("#format-grid");
  const list = document.querySelector("#calendar-list");
  const empty = document.querySelector("#calendar-empty");
  const count = document.querySelector("#calendar-count");
  const formatSel = document.querySelector("#filter-format");
  const trackSel = document.querySelector("#filter-track");
  const levelSel = document.querySelector("#filter-level");
  const reset = document.querySelector("#calendar-reset");

  if (!data || !list) {
    if (empty) {
      empty.hidden = false;
      empty.textContent = "Нет данных сезона. Проверь файл data/season.js.";
    }
    return;
  }

  const byId = Object.fromEntries(data.formats.map((format) => [format.id, format]));
  const trackLabel = Object.fromEntries(data.tracks.map((track) => [track.id, track.label]));
  const levelLabel = Object.fromEntries(data.levels.map((level) => [level.id, level.label]));
  const dateFormat = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  function addOption(select, value, label) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  }

  function mountFormats() {
    data.formats.forEach((format) => {
      const article = document.createElement("article");
      article.className = "format-card";
      const code = document.createElement("p");
      code.className = "code";
      code.textContent = format.code;
      const title = document.createElement("h3");
      title.textContent = format.name;
      const thought = document.createElement("p");
      thought.textContent = format.thought;
      const meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = `${trackLabel[format.track]} · выход: ${format.output}`;
      article.append(code, title, thought, meta);
      grid.appendChild(article);
    });
  }

  function render() {
    const format = formatSel.value;
    const track = trackSel.value;
    const level = levelSel.value;
    const events = data.events
      .filter((event) => {
        if (format && event.format !== format) return false;
        if (track && event.track !== track) return false;
        if (level && !event.levels.includes(level)) return false;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    list.replaceChildren();
    count.textContent = String(events.length);
    empty.hidden = events.length !== 0;

    events.forEach((event) => {
      const info = byId[event.format];
      const article = document.createElement("article");
      article.className = "event";
      const code = document.createElement("p");
      code.className = "code";
      code.textContent = info ? info.code : event.format;
      const title = document.createElement("h3");
      title.textContent = event.title;
      const meta = document.createElement("p");
      meta.className = "meta";
      const when = dateFormat.format(new Date(`${event.date}T00:00:00`));
      const levels = event.levels.map((id) => levelLabel[id] || id).join(", ");
      meta.textContent = `${when} · ${trackLabel[event.track] || event.track} · ${levels}`;
      const note = document.createElement("p");
      note.textContent = event.note;
      const output = document.createElement("p");
      output.className = "step-out";
      output.textContent = `Выход: ${event.output}`;
      article.append(code, title, meta, note, output);
      list.appendChild(article);
    });
  }

  addOption(formatSel, "", "Все форматы");
  data.formats.forEach((format) => addOption(formatSel, format.id, `${format.code} ${format.name}`));
  addOption(trackSel, "", "Все треки");
  data.tracks.forEach((track) => addOption(trackSel, track.id, track.label));
  addOption(levelSel, "", "Все уровни");
  data.levels.forEach((level) => addOption(levelSel, level.id, level.label));

  [formatSel, trackSel, levelSel].forEach((select) => {
    select.addEventListener("change", render);
  });
  reset.addEventListener("click", () => {
    formatSel.value = "";
    trackSel.value = "";
    levelSel.value = "";
    render();
  });

  mountFormats();
  render();
})();