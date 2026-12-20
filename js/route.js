(function () {
  const data = window.MOLVA_DATA;
  const levelBox = document.querySelector("#route-levels");
  const formatBox = document.querySelector("#route-formats");
  const result = document.querySelector("#route-result");
  const linkInput = document.querySelector("#route-link");
  const queryView = document.querySelector("#route-query");
  const notice = document.querySelector("#route-notice");
  const resetBtn = document.querySelector("#route-reset");

  if (!data || !levelBox) {
    if (notice) notice.textContent = "Нет данных сезона. Проверь файл data/season.js.";
    return;
  }

  const byId = Object.fromEntries(data.formats.map((format) => [format.id, format]));
  const levelLabel = Object.fromEntries(data.levels.map((level) => [level.id, level.label]));
  const trackLabel = Object.fromEntries(data.tracks.map((track) => [track.id, track.label]));
  const trackRank = { skill: 0, practice: 1, access: 2 };

  const entry = {
    school: ["t01", "t02"],
    student: ["t02", "t04", "t06"],
    spec: ["t03", "t05", "t06"],
  };

  const entryWhy = {
    school: "Школьнику нужен вход в сезон: лекция или гейм-джем.",
    student: "Студенту нужна практика: гейм-джем, разбор или инкубатор.",
    spec: "Специалисту до 3 лет нужен ассессмент, журнал GIKI или инкубатор.",
  };

  const state = {
    level: null,
    tracks: [],
    notice: "",
  };

  function codes(ids) {
    return ids.map((id) => `${byId[id].code} ${byId[id].name}`).join(", ");
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function mount() {
    data.levels.forEach((level) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.dataset.level = level.id;
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = level.label;
      btn.addEventListener("click", () => {
        state.level = state.level === level.id ? null : level.id;
        state.notice = "";
        render();
      });
      levelBox.appendChild(btn);
    });

    data.formats.forEach((format) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice choice-format";
      btn.dataset.track = format.id;
      btn.setAttribute("aria-pressed", "false");
      const code = el("span", "code", format.code);
      const name = el("span", null, format.name);
      const meta = el("small", null, `${trackLabel[format.track]} · ${format.output}`);
      btn.append(code, name, meta);
      btn.addEventListener("click", () => toggleTrack(format.id));
      formatBox.appendChild(btn);
    });

    resetBtn.addEventListener("click", () => {
      state.level = null;
      state.tracks = [];
      state.notice = "";
      render();
    });
  }

  function toggleTrack(id) {
    state.notice = "";
    const index = state.tracks.indexOf(id);
    if (index >= 0) {
      state.tracks.splice(index, 1);
    } else if (state.tracks.length >= 3) {
      state.notice = "Маршрут вмещает три формата. Сними один, чтобы взять другой.";
    } else {
      state.tracks.push(id);
    }
    render();
  }

  function sortedTracks(ids) {
    return [...ids].sort((a, b) => {
      const left = byId[a];
      const right = byId[b];
      const rank = trackRank[left.track] - trackRank[right.track];
      if (rank !== 0) return rank;
      return left.id.localeCompare(right.id);
    });
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);
    const notes = [];
    const level = params.get("level");

    if (level && !entry[level]) {
      notes.push(`В ссылке незнакомый уровень «${level}». Доступны: school, student, spec.`);
    } else if (level) {
      state.level = level;
    }

    const raw = (params.get("tracks") || "")
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    const bad = [];
    const good = [];

    raw.forEach((id) => {
      if (!byId[id]) bad.push(id);
      else if (!good.includes(id)) good.push(id);
    });

    if (bad.length) {
      notes.push(`В ссылке незнакомый формат: ${bad.join(", ")}. Он не вошёл в маршрут.`);
    }
    if (good.length > 3) {
      notes.push(`В ссылке больше трёх форматов. Не взяты: ${good.slice(3).join(", ")}.`);
      state.tracks = good.slice(0, 3);
    } else {
      state.tracks = good;
    }

    state.notice = notes.join(" ");
  }

  function canonicalSearch() {
    const parts = [];
    if (state.level) parts.push(`level=${state.level}`);
    if (state.tracks.length) {
      parts.push(`tracks=${[...state.tracks].sort().join(",")}`);
    }
    return parts.join("&");
  }

  function writeUrl() {
    const search = canonicalSearch();
    const next = `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
    const current = `${location.pathname}${location.search}${location.hash}`;
    if (current !== next) history.replaceState(null, "", next);
    queryView.textContent = search ? `?${search}` : "Ссылки пока нет: выбери уровень или формат.";
    const href = location.href.split("#")[0];
    linkInput.value = search ? href : "";
  }

  function entryLine(level) {
    return `${entryWhy[level]} Нужны ${codes(entry[level])}.`;
  }

  function render() {
    levelBox.querySelectorAll("button").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.level === state.level ? "true" : "false");
    });
    formatBox.querySelectorAll("button").forEach((btn) => {
      btn.setAttribute("aria-pressed", state.tracks.includes(btn.dataset.track) ? "true" : "false");
    });

    notice.textContent = state.notice;
    writeUrl();
    result.replaceChildren();
    result.className = "ticket";

    if (!state.level && state.tracks.length === 0) {
      result.append(
        el("p", "ticket-stamp", "Пусто"),
        el("p", null, "Выбери уровень и от одного до трёх форматов. Маршрут появится здесь.")
      );
      return;
    }

    if (!state.level) {
      result.classList.add("is-draft");
      result.append(
        el("p", "ticket-stamp", "Черновик"),
        el("p", null, "Уровень ещё не выбран. Без него нельзя понять, с чего маршрут начинается.")
      );
      return;
    }

    if (state.tracks.length === 0) {
      result.classList.add("is-draft");
      result.append(
        el("p", "ticket-stamp", "Черновик"),
        el("p", "ticket-who", levelLabel[state.level]),
        el("p", null, "Выбери от одного до трёх форматов."),
        el("p", null, entryLine(state.level))
      );
      return;
    }

    const steps = sortedTracks(state.tracks);
    const ready = steps.some((id) => entry[state.level].includes(id));
    result.classList.add(ready ? "is-ready" : "is-draft");
    result.append(
      el("p", "ticket-stamp", ready ? "Маршрут" : "Черновик"),
      el("p", "ticket-who", levelLabel[state.level])
    );

    if (!ready) {
      result.append(
        el("p", null, entryLine(state.level)),
        el("p", null, `Сейчас в наборе: ${codes(steps)}. Этого входа нет, поэтому маршрут не собран.`)
      );
      return;
    }

    const list = document.createElement("ol");
    list.className = "steps";
    steps.forEach((id, index) => {
      const format = byId[id];
      const item = document.createElement("li");
      item.append(
        el("p", "step-kicker", `${index + 1}. ${trackLabel[format.track]} · ${format.code}`),
        el("h3", null, format.name),
        el("p", null, format.step),
        el("p", "step-out", `Выход: ${format.output}`)
      );
      list.appendChild(item);
    });
    result.appendChild(list);
  }

  mount();
  readUrl();
  render();
})();