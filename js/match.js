(function () {
  const data = window.MOLVA_DATA;
  const skillBox = document.querySelector("#match-skills");
  const levelBox = document.querySelector("#match-levels");
  const notice = document.querySelector("#match-notice");
  const calc = document.querySelector("#match-calc");
  const reset = document.querySelector("#match-reset");
  const stage = document.querySelector("#match-stage");

  if (!data || !skillBox) return;

  const order = ["school", "student", "spec"];
  const stepOrder = ["match", "review", "reveal"];
  const stepNames = ["MATCH", "HR REVIEW", "IDENTITY REVEAL"];
  const state = { skills: [], level: null, step: "input", result: null };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function mount() {
    data.skills.forEach((skill) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.textContent = skill;
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        if (state.step !== "input") return;
        const index = state.skills.indexOf(skill);
        notice.textContent = "";
        if (index >= 0) state.skills.splice(index, 1);
        else if (state.skills.length >= 3) {
          notice.textContent = "Нужны ровно три навыка. Сними один, чтобы заменить.";
        } else state.skills.push(skill);
        paintChoices();
      });
      skillBox.appendChild(btn);
    });

    data.levels.forEach((level) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.textContent = level.label;
      btn.dataset.level = level.id;
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", () => {
        if (state.step !== "input") return;
        state.level = state.level === level.id ? null : level.id;
        notice.textContent = "";
        paintChoices();
      });
      levelBox.appendChild(btn);
    });

    calc.addEventListener("click", onCalc);
    reset.addEventListener("click", onReset);
  }

  function paintChoices() {
    const locked = state.step !== "input";
    skillBox.querySelectorAll("button").forEach((btn) => {
      btn.setAttribute("aria-pressed", state.skills.includes(btn.textContent) ? "true" : "false");
      btn.disabled = locked;
    });
    levelBox.querySelectorAll("button").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.level === state.level ? "true" : "false");
      btn.disabled = locked;
    });
  }

  function levelPoints(user, role) {
    const distance = Math.abs(order.indexOf(user) - order.indexOf(role));
    if (distance === 0) return 30;
    if (distance === 1) return 15;
    return 0;
  }

  function levelWord(points) {
    if (points === 30) return "точный";
    if (points === 15) return "соседний";
    return "далёкий";
  }

  function onCalc() {
    if (state.skills.length !== 3 || !state.level) {
      const missing = [];
      if (state.skills.length !== 3) missing.push(`навыков сейчас ${state.skills.length}, нужно 3`);
      if (!state.level) missing.push("уровень не выбран");
      notice.textContent = `Совпадение не считается: ${missing.join("; ")}.`;
      return;
    }

    let best = null;
    data.vacancies.forEach((vacancy) => {
      const matched = vacancy.skills.filter((skill) => state.skills.includes(skill));
      const skill = (matched.length / 3) * 70;
      const level = levelPoints(state.level, vacancy.level);
      const total = skill + level;
      const row = { vacancy, matched, skill, level, total };
      const betterScore = !best || total > best.total;
      const sameScoreEarlierId =
        best &&
        total === best.total &&
        vacancy.id.localeCompare(best.vacancy.id, "en", { numeric: true }) < 0;
      if (betterScore || sameScoreEarlierId) best = row;
    });

    state.result = best;
    state.step = "match";
    notice.textContent = "";
    paintChoices();
    paintStage();
  }

  function paintStage() {
    stage.replaceChildren();
    if (state.step === "input" || !state.result) {
      stage.append(
        el("p", "stage-kicker", "Ждёт ввода"),
        el("p", null, "Процент появится после трёх навыков, уровня и кнопки «Посчитать». Один клик его не открывает.")
      );
      return;
    }

    const { vacancy, matched, skill, level, total } = state.result;
    const percent = Math.round(total);
    const steps = document.createElement("ol");
    steps.className = "reveal-steps";
    stepNames.forEach((name, index) => {
      const item = document.createElement("li");
      const reached = stepOrder.indexOf(state.step) >= index;
      item.textContent = name;
      if (stepOrder[index] === state.step) item.className = "is-current";
      else if (!reached) item.className = "is-locked";
      steps.appendChild(item);
    });
    stage.appendChild(steps);

    if (state.step === "match") {
      stage.append(
        el("p", "pct", `${percent}%`),
        el("h3", null, "MATCH"),
        el("p", null, `Тип роли: ${vacancy.roleType}.`),
        el("p", null, "Имени и аватара нет. Какие навыки совпали, видно только на HR REVIEW.")
      );
      stage.appendChild(nextButton("Открыть HR REVIEW", "review"));
      return;
    }

    if (state.step === "review") {
      const gap = vacancy.skills.filter((item) => !state.skills.includes(item));
      stage.append(
        el("h3", null, "HR REVIEW"),
        el("p", null, `${percent}%. Навыки: ${matched.length} из 3 → ${skill.toFixed(1)} из 70. Уровень ${levelWord(level)} → ${level} из 30.`),
        el("p", null, matched.length ? `Совпали: ${matched.join(", ")}.` : "Ни один навык не совпал."),
        el("p", null, gap.length ? `Дыра: ${gap.join(", ")}.` : "Дыры по навыкам этой роли нет."),
        el("p", null, "Личность роли всё ещё закрыта: нет имени, аватара и текста роли."),
        nextButton("Раскрыть личность", "reveal")
      );
      return;
    }

    stage.append(
      el("h3", null, "IDENTITY REVEAL"),
      el("p", "pct", `${percent}%`),
      el("p", null, vacancy.roleType),
      el("p", null, vacancy.reveal),
      el("p", "ticket-stamp", "Демо · не работодатель"),
      el("p", null, "Лига не гарантирует трудоустройство.")
    );
  }

  function nextButton(label, step) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn";
    btn.textContent = label;
    btn.addEventListener("click", () => {
      const expected = stepOrder[stepOrder.indexOf(step) - 1];
      if (state.step !== expected) return;
      state.step = step;
      paintStage();
    });
    return btn;
  }

  function onReset() {
    state.skills = [];
    state.level = null;
    state.step = "input";
    state.result = null;
    notice.textContent = "";
    paintChoices();
    paintStage();
  }

  mount();
  paintChoices();
  paintStage();
})();