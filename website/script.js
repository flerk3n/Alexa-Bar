/* Alexa Bar landing page */
(() => {
  "use strict";

  const REPO = "flerk3n/Alexa-Bar";
  const $ = (id) => document.getElementById(id);
  const all = (sel) => document.querySelectorAll(sel);
  const root = document.documentElement;

  /* ---------------------------------------------------------- Demo state */
  // The app's own presets.
  const WHITES = [["Warm", "#ffb766"], ["Soft", "#ffc787"], ["White", "#f0d9b8"], ["Daylight", "#e2ddd7"], ["Cool", "#cfe3ff"]];
  const COLOURS = [
    ["Red", "#ff3b30"], ["Orange", "#ff8c1a"], ["Gold", "#ffc21a"], ["Yellow", "#ffe633"], ["Green", "#33d659"], ["Turquoise", "#40e0d1"],
    ["Cyan", "#33ccff"], ["Sky blue", "#73b8ff"], ["Blue", "#2966ff"], ["Purple", "#a35cff"], ["Magenta", "#f240cc"], ["Pink", "#ff73a6"],
  ];
  const PRESETS = [...WHITES, ...COLOURS].map(([name, hex], i) => ({
    name,
    hex,
    label: i < 5 && name !== "White" ? `${name} White` : name,
    deep: ["Blue", "Purple"].includes(name),
  }));

  const lights = {
    desk: { name: "Desk Lamp", on: true, level: 80, preset: PRESETS[1] },
    living: { name: "Living Room", on: true, level: 60, preset: PRESETS[0] },
  };
  const plugs = {
    coffee: { name: "Coffee Maker", on: true },
    fan: { name: "Desk Fan", on: true },
  };
  const devices = { ...lights, ...plugs };
  let editing = "desk";
  let editingFrom = null;

  /* ---------------------------------------------------------- Swatches */
  const swatches = [];
  const addSwatch = (host, preset, target) => {
    const b = document.createElement("button");
    const s = document.createElement("span");
    b.type = "button";
    b.style.setProperty("--c", preset.hex);
    b.classList.toggle("deep", preset.deep);
    s.textContent = preset.name;
    b.append(s);
    b.addEventListener("click", () => {
      Object.assign(lights[target()], { preset, on: true });
      render();
    });
    host.append(b);
    swatches.push({ b, preset, target });
  };
  PRESETS.forEach((p, i) => {
    addSwatch(i < 5 ? $("whites") : $("colours"), p, () => editing);
    addSwatch($("strips"), p, () => "desk");
  });

  /* ---------------------------------------------------------- Render */
  const fillSlider = (input, out, value) => {
    input.value = value;
    // Keeps the fill under the centre of the 28px thumb.
    input.style.setProperty("--v", `calc(14px + (100% - 28px) * ${value / 100})`);
    out.textContent = `${value}%`;
    input.parentElement.classList.toggle("high", value > 72);
  };
  const statusOf = (d) => (d.on ? (d.preset ? `On · ${d.level}% · ${d.preset.label}` : "On") : "Off");

  const render = () => {
    for (const [id, d] of Object.entries(devices)) {
      all(`[data-power="${id}"]`).forEach((b) => b.setAttribute("aria-pressed", String(d.on)));
      all(`[data-status="${id}"]`).forEach((el) => (el.textContent = statusOf(d)));
    }
    for (const [id, l] of Object.entries(lights)) {
      const card = document.querySelector(`[data-light="${id}"]`);
      card.classList.toggle("on", l.on);
      card.style.setProperty("--c", l.on ? l.preset.hex : "#c3c9cf");
      card.style.setProperty("--on", l.on && l.preset.deep ? "#fff" : "#2b2117");
      fillSlider(card.querySelector("input"), card.querySelector("output"), l.level);
      root.style.setProperty(`--${id}`, l.preset.hex);
      root.style.setProperty(`--${id}-a`, l.on ? String(0.2 + 0.0075 * l.level) : "0");
    }
    for (const [id, p] of Object.entries(plugs)) {
      document.querySelector(`.plug[data-power="${id}"]`).classList.toggle("on", p.on);
      root.classList.toggle(`${id}-on`, p.on);
    }
    for (const { b, preset, target } of swatches) {
      const l = lights[target()];
      b.setAttribute("aria-pressed", String(l.on && l.preset === preset));
    }
    $("count").textContent = `4 devices · ${Object.values(devices).filter((d) => d.on).length} on`;
    $("d-name").textContent = lights[editing].name;
    $("d-status").textContent = statusOf(lights[editing]);
  };

  const setVolume = (v) => {
    fillSlider($("vol"), $("vol-pct"), v);
    $("vol-status").textContent = `Online · Volume ${v}%`;
    root.style.setProperty("--vol", String(v / 100));
  };

  let sayTimer;
  const say = (text) => {
    $("say").textContent = text;
    $("say").classList.add("show");
    clearTimeout(sayTimer);
    sayTimer = setTimeout(hush, 4000);
  };
  const hush = () => $("say").classList.remove("show");

  /* ---------------------------------------------------------- Controls */
  all("[data-power]").forEach((b) =>
    b.addEventListener("click", () => {
      const d = devices[b.dataset.power];
      d.on = !d.on;
      render();
    })
  );
  all("[data-level]").forEach((input) =>
    input.addEventListener("input", () => {
      Object.assign(lights[input.dataset.level], { level: Number(input.value), on: true });
      render();
    })
  );
  all("[data-off]").forEach((b) =>
    b.addEventListener("click", () => {
      Object.values(b.dataset.off === "lights" ? lights : plugs).forEach((d) => (d.on = false));
      render();
    })
  );
  all("[data-open]").forEach((b) =>
    b.addEventListener("click", () => {
      editing = b.dataset.open;
      editingFrom = b;
      $("home").hidden = true;
      $("detail").hidden = false;
      render();
      $("back").focus({ preventScroll: true });
    })
  );
  const goBack = () => {
    $("detail").hidden = true;
    $("home").hidden = false;
    if (editingFrom) editingFrom.focus({ preventScroll: true });
  };
  $("back").addEventListener("click", goBack);
  $("panel").addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("detail").hidden) goBack();
  });
  $("vol").addEventListener("input", () => setVolume(Number($("vol").value)));
  $("speak").addEventListener("click", () => say("Dinner’s ready."));
  $("stop").addEventListener("click", hush);

  // A small stand-in for Alexa: enough to answer the obvious commands.
  const answer = (raw) => {
    const t = raw.toLowerCase();
    let targets = Object.values(devices).filter((d) => t.includes(d.name.toLowerCase()));
    if (!targets.length) {
      if (/\bfan\b/.test(t)) targets = [plugs.fan];
      else if (/coffee/.test(t)) targets = [plugs.coffee];
      else if (/lights|lamps/.test(t)) targets = Object.values(lights);
      else if (/living/.test(t)) targets = [lights.living];
      else if (/lamp|light|desk/.test(t)) targets = [lights.desk];
      else if (/everything|\ball\b/.test(t)) targets = Object.values(devices);
    }
    const lit = targets.filter((d) => d.preset);
    const preset = [...PRESETS].reverse().find((p) => new RegExp(`\\b${p.name.toLowerCase()}\\b`).test(t));
    const level = t.match(/\b(\d{1,3})\s*(%|percent)/);
    // Timers and schedules need a real Echo.
    if (/\b(in|at) \d/.test(t)) return "On your Mac, your Echo would do that.";
    if (level && /volume/.test(t)) { setVolume(Math.min(100, Number(level[1]))); return "OK."; }
    if (/\boff\b/.test(t) && targets.length) targets.forEach((d) => (d.on = false));
    else if (lit.length && (preset || level)) {
      lit.forEach((d) => {
        d.on = true;
        if (preset) d.preset = preset;
        if (level) d.level = Math.min(100, Math.max(1, Number(level[1])));
      });
    } else if (/\bon\b/.test(t) && targets.length) targets.forEach((d) => (d.on = true));
    else return "On your Mac, your Echo would answer that.";
    render();
    return "OK.";
  };
  $("ask").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("ask-text").value.trim();
    if (!text) return;
    say(answer(text));
    $("ask-text").value = "";
  });

  // The ring opens and closes the panel, as it does in the menu bar.
  $("ring").addEventListener("click", () => {
    const away = window.scrollY > 200;
    const shut = away ? false : !$("panel").classList.contains("shut");
    $("panel").classList.toggle("shut", shut);
    $("ring").setAttribute("aria-expanded", String(!shut));
    if (away) window.scrollTo({ top: 0 });
  });

  setVolume(45);
  render();

  /* ---------------------------------------------------------- After download: show the install steps */
  all("[data-download]").forEach((a) =>
    a.addEventListener("click", () => {
      // The browser keeps the page open while the DMG downloads.
      setTimeout(() => {
        $("started").hidden = false;
        $("install").scrollIntoView();
      }, 450);
    })
  );

  /* ---------------------------------------------------------- Copy buttons */
  all("[data-copy]").forEach((btn) =>
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        btn.textContent = "Copied";
      } catch {
        btn.textContent = "Press ⌘C";
      }
      setTimeout(() => (btn.textContent = "Copy"), 1600);
    })
  );

  /* ---------------------------------------------------------- Live release info */
  // Keeps the download button pointing at the newest DMG without editing the page.
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((rel) => {
      const dmg = (rel.assets || []).find((a) => a.name.endsWith(".dmg"));
      if (!dmg) return;
      all("[data-download]").forEach((a) => (a.href = dmg.browser_download_url));
      all("[data-version]").forEach((el) => (el.textContent = rel.tag_name));
      all("[data-size]").forEach((el) => (el.textContent = `${Math.round(dmg.size / 1048576)} MB`));
    })
    .catch(() => { /* static fallbacks in the HTML stay */ });
})();
