(function () {
  const form = document.querySelector("#passport-form");
  const notice = document.querySelector("#passport-notice");
  const preview = document.querySelector("#passport-preview");
  const pngBtn = document.querySelector("#passport-png");
  const pdfBtn = document.querySelector("#passport-pdf");
  const resetBtn = document.querySelector("#passport-reset");
  const canvas = document.querySelector("#passport-canvas");

  if (!form || !canvas) return;

  const fields = [
    ["alias", "Псевдоним"],
    ["level", "Уровень"],
    ["direction", "Направление"],
    ["skill", "Главный навык"],
    ["output", "Выход сезона"],
  ];

  let jpeg = null;
  let pngBlob = null;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const values = {};
    const missing = [];
    fields.forEach(([name, label]) => {
      const value = String(form.elements[name].value || "").trim();
      values[name] = value;
      if (!value) missing.push(label);
    });
    if (missing.length) {
      clearCard();
      notice.textContent = `Карточки нет. Заполни: ${missing.join(", ")}.`;
      return;
    }
    await document.fonts.ready;
    draw(values);
    pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    const jpegBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    jpeg = new Uint8Array(await jpegBlob.arrayBuffer());
    preview.hidden = false;
    pngBtn.disabled = false;
    pdfBtn.disabled = false;
    notice.textContent = "Карточка собрана. Это учебный паспорт, не документ Кластера и не анкета работодателя.";
  });

  form.addEventListener("input", () => {
    if (!pngBlob && !jpeg) return;
    clearCard();
    notice.textContent = "Поля изменились. Собери карточку заново.";
  });

  pngBtn.addEventListener("click", () => {
    if (!pngBlob) return;
    download(pngBlob, "molva-hr-passport.png");
  });

  pdfBtn.addEventListener("click", () => {
    if (!jpeg) return;
    const pdf = buildPdf(jpeg, canvas.width, canvas.height);
    download(new Blob([pdf], { type: "application/pdf" }), "molva-hr-passport.pdf");
  });

  resetBtn.addEventListener("click", () => {
    form.reset();
    clearCard();
    notice.textContent = "";
  });

  function clearCard() {
    pngBlob = null;
    jpeg = null;
    preview.hidden = true;
    pngBtn.disabled = true;
    pdfBtn.disabled = true;
  }

  function draw(values) {
    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    // Белый фон
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    // Мягкое свечение для рамки и печати
    ctx.shadowColor = "rgba(0, 230, 118, 0.4)";
    ctx.shadowBlur = 12;

    // Чёрная рамка
    ctx.strokeStyle = "#0a0a0a";
    ctx.lineWidth = 8;
    ctx.strokeRect(28, 28, width - 56, height - 56);

    // Чёрная полоса слева
    ctx.fillStyle = "#0a0a0a";
    ctx.fillRect(28, 28, 18, height - 56);

    // Заголовок — зелёный, лёгкое свечение
    ctx.fillStyle = "#00a844";
    ctx.font = "700 28px Unbounded, sans-serif";
    ctx.textAlign = "left";
    ctx.shadowColor = "rgba(0, 230, 118, 0.3)";
    ctx.shadowBlur = 5;
    ctx.fillText("МОЛВА · HR-ПАСПОРТ", 72, 92);

    // Псевдоним — чёрный, без размытия
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#0a0a0a";
    fitAlias(ctx, values.alias, width - 340);
    ctx.fillText(values.alias, 72, 188);

    const rows = [
      ["Уровень", labelLevel(values.level)],
      ["Направление", labelDirection(values.direction)],
      ["Главный навык", values.skill],
      ["Выход сезона", labelOutput(values.output)],
    ];
    rows.forEach((row, index) => {
      const y = 280 + index * 74;
      ctx.font = "700 26px Manrope, sans-serif";
      ctx.fillStyle = "#00a844";
      ctx.shadowColor = "rgba(0, 230, 118, 0.3)";
      ctx.shadowBlur = 5;
      ctx.fillText(row[0], 72, y);
      ctx.font = "600 30px Manrope, sans-serif";
      ctx.fillStyle = "#0a0a0a";
      ctx.shadowBlur = 0;
      ctx.fillText(row[1], 390, y);
    });

    // Дисклеймер — зелёный, лёгкое свечение
    ctx.fillStyle = "#00a844";
    ctx.shadowColor = "rgba(0, 230, 118, 0.3)";
    ctx.shadowBlur = 5;
    ctx.font = "700 24px Manrope, sans-serif";
    wrapText(
      ctx,
      "Лига не гарантирует трудоустройство. Учебная карточка прототипа, не документ работодателя.",
      72,
      590,
      width - 160,
      34
    );

    // Печать — зелёная со свечением
    ctx.beginPath();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#00a844";
    ctx.shadowColor = "rgba(0, 230, 118, 0.45)";
    ctx.shadowBlur = 12;
    ctx.arc(width - 150, 168, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#00a844";
    ctx.font = "700 18px Unbounded, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("СЕЗОН", width - 150, 158);
    ctx.fillText("01/2026", width - 150, 186);
    ctx.textAlign = "left";
    ctx.shadowBlur = 0;
  }

  function fitAlias(ctx, text, maxWidth) {
    let size = 64;
    ctx.font = `700 ${size}px Unbounded, sans-serif`;
    while (size > 32 && ctx.measureText(text).width > maxWidth) {
      size -= 2;
      ctx.font = `700 ${size}px Unbounded, sans-serif`;
    }
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(" ");
    let line = "";
    words.forEach((word) => {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = word;
        y += lineHeight;
      } else {
        line = test;
      }
    });
    if (line) ctx.fillText(line, x, y);
  }

  function labelLevel(id) {
    return { school: "Школьник", student: "Студент", spec: "Специалист до 3 лет" }[id] || id;
  }

  function labelDirection(id) {
    return { games: "Игры", animation: "Анимация", both: "Игры и анимация" }[id] || id;
  }

  function labelOutput(id) {
    return { prototype: "Прототип", pitch: "Питч", report: "Отчёт" }[id] || id;
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildPdf(jpegBytes, width, height) {
    const encoder = new TextEncoder();
    const parts = [];
    const pushString = (value) => parts.push(encoder.encode(value));
    const length = () => parts.reduce((sum, part) => sum + part.length, 0);

    pushString("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    const offsets = [0];

    function object(number, chunks) {
      offsets[number] = length();
      pushString(`${number} 0 obj\n`);
      chunks.forEach((chunk) => {
        if (typeof chunk === "string") pushString(chunk);
        else parts.push(chunk);
      });
      pushString("\nendobj\n");
    }

    object(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
    object(2, ["<< /Type /Pages /Count 1 /Kids [3 0 R] >>"]);
    object(3, [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents 4 0 R /Resources << /XObject << /Im0 5 0 R >> >> >>`,
    ]);
    const content = `q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q`;
    object(4, [`<< /Length ${encoder.encode(content).length} >>\nstream\n${content}\nendstream`]);

    offsets[5] = length();
    pushString("5 0 obj\n");
    pushString(
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    parts.push(jpegBytes);
    pushString("\nendstream\nendobj\n");

    const xrefAt = length();
    let xref = "xref\n0 6\n0000000000 65535 f \n";
    for (let index = 1; index <= 5; index += 1) {
      xref += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
    }
    pushString(xref);
    pushString(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`);

    const total = length();
    const out = new Uint8Array(total);
    let offset = 0;
    parts.forEach((part) => {
      out.set(part, offset);
      offset += part.length;
    });
    return out;
  }
})();