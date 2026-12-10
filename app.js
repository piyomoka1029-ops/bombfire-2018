const root = document.querySelector("#story");
const dots = document.querySelector(".dots");

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
}

function renderSlide(slide) {
  const section = node("section", "slide");
  section.id = slide.id;
  if (slide.theme) section.dataset.theme = slide.theme;
  const inner = node("div", "slide-inner");
  if (slide.kicker) inner.append(node("p", "kicker", slide.kicker));
  inner.append(node(slide.id === "cover" ? "h1" : "h2", slide.size === "hero" ? "hero" : "", slide.title));
  if (slide.lede) inner.append(node("p", "lede", slide.lede));
  if (slide.stats) {
    const list = node("ul", "stats");
    for (const stat of slide.stats) {
      const item = node("li");
      item.append(node("span", "", stat.label), node("strong", "", stat.value));
      list.append(item);
    }
    inner.append(list);
  }
  if (slide.rows) inner.append(renderRows(slide.rows, slide.numbered));
  if (slide.bars) inner.append(renderBars(slide.bars));
  if (slide.hours) inner.append(renderHours(slide.hours));
  if (slide.list && slide.list.length) inner.append(renderList(slide.list));
  if (slide.fine) inner.append(node("p", "fine", slide.fine));
  section.append(inner);
  return section;
}

function renderRows(rows, numbered) {
  const list = node("ul", numbered ? "rows ranked" : "rows");
  rows.forEach((row, index) => {
    const item = node("li", "row");
    if (numbered) item.append(node("span", "rank", String(index + 1)));
    item.append(node("span", "row-label", row.label), node("span", "row-value", row.value));
    if (row.note) item.append(node("span", "row-note", row.note));
    list.append(item);
  });
  return list;
}

function renderBars(bars) {
  const list = node("ul", "bars");
  for (const bar of bars) {
    const item = node("li", bar.peak ? "bar peak" : "bar");
    const track = node("span", "track");
    const fill = node("span");
    fill.style.width = `${Math.max(2, Math.round(bar.value * 100))}%`;
    track.append(fill);
    item.append(node("span", "bar-label", bar.label), track, node("span", "bar-text", bar.text));
    list.append(item);
  }
  return list;
}

function renderHours(hours) {
  const wrap = node("div");
  const chart = node("div", "hours");
  const max = Math.max(...hours.map((hour) => hour.count));
  for (const hour of hours) {
    const bar = node("i", hour.peak ? "peak" : "");
    bar.style.height = `${Math.max(4, Math.round((hour.count / max) * 100))}%`;
    bar.title = `${hour.hour}時 ${hour.count}回`;
    chart.append(bar);
  }
  const labels = node("div", "hour-labels");
  labels.append(node("span", "", "0"), node("span", "", "12"), node("span", "", "23"));
  wrap.append(chart, labels);
  return wrap;
}

function renderList(items) {
  const list = node("ul", "list");
  for (const item of items) {
    const row = node("li");
    row.append(node("strong", "", item.title), node("span", "", item.body));
    list.append(row);
  }
  return list;
}

function mount(slides) {
  document.title = slides[0].title;
  for (const slide of slides) {
    root.append(renderSlide(slide));
    const button = node("button");
    button.type = "button";
    button.setAttribute("aria-label", slide.kicker || slide.title);
    button.addEventListener("click", () => {
      const target = document.getElementById(slide.id);
      window.scrollTo({ top: target.offsetTop, behavior: "auto" });
    });
    dots.append(button);
  }
  const buttons = [...dots.children];
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const index = slides.findIndex((slide) => slide.id === entry.target.id);
        buttons.forEach((button, buttonIndex) => {
          if (buttonIndex === index) button.setAttribute("aria-current", "true");
          else button.removeAttribute("aria-current");
        });
      }
    },
    { threshold: 0.55 },
  );
  for (const section of root.children) observer.observe(section);
  window.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "PageDown" && event.key !== "PageUp") return;
    const sections = [...root.children];
    const index = sections.findIndex((section) => {
      const box = section.getBoundingClientRect();
      return box.top >= -20 && box.top < window.innerHeight * 0.6;
    });
    const next = event.key === "ArrowDown" || event.key === "PageDown" ? index + 1 : index - 1;
    if (sections[next]) window.scrollTo({ top: sections[next].offsetTop, behavior: "auto" });
  });
}

fetch("slides.json")
  .then((response) => {
    if (!response.ok) throw new Error("summary");
    return response.json();
  })
  .then(mount)
  .catch(() => {
    root.append(node("section", "slide", ""));
    root.firstChild.append(node("div", "slide-inner"));
    root.querySelector(".slide-inner").append(
      node("h2", "", "集計がありません"),
      node("p", "lede", "npm run analyze のあと、npm run build を実行してください。"),
    );
  });
