const all = window.items;
const byId = id => document.getElementById(id);
const quiz = byId("quiz");
const categories = ["All", "Implants", "Cores", "Chips"];
const day = 86400000;
let progress = {};
try { progress = JSON.parse(localStorage.getItem("runner-recall-v1")) || {}; } catch {}
let category = "All", last, card, answered = false, choices = [], turn = 0;
const cooldown = new Map();
const pool = () => all.filter(item => category === "All" || item.kind === category);
const state = item => progress[item.id] || { streak: 0, due: 0 };
function el(tag, content, parent = quiz, className) {
  const node = document.createElement(tag);
  node.textContent = content;
  if (className) node.className = className;
  parent.append(node);
  return node;
}
function button(label, action, parent = quiz, primary = false) {
  const node = el("button", label, parent, primary ? "primary" : "");
  node.type = "button";
  node.onclick = action;
  return node;
}
function shuffle(items) {
  const result = [...items];
  for (let i=result.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
function stats() {
  const items = pool(), n = items.filter(item => state(item).streak >= 3).length;
  byId("known").textContent = n + " / " + items.length + " learned";
  byId("progress").max = items.length || 1;
  byId("progress").value = n;
  byId("progress").setAttribute("aria-label","Items learned");
  byId("due").textContent = items.filter(item => state(item).due <= Date.now()).length + " new or due";
}
function next(allowEarly = false, focus = false) {
  turn++;
  answered = false;
  choices = [];
  quiz.replaceChildren();
  stats();
  const items = pool();
  const due = items.filter(item => state(item).due <= Date.now());
  const available = due.filter(item => item.id !== last && (cooldown.get(item.id) || 0) <= turn);
  const candidates = available.length ? available : due.length ? due : allowEarly ? items.filter(item => item.id !== last) : [];
  card = shuffle(candidates).sort((a,b) => Number(a.id===last)-Number(b.id===last) || Number(!progress[a.id])-Number(!progress[b.id]) || state(a).due-state(b).due)[0] || (allowEarly ? items[0] : null);
  if (!card) {
    el("h2", items.length ? "You're caught up." : "No verified cards yet.");
    el("p", items.length ? "Come back for your scheduled reviews, or keep practicing now." : "Try another category.");
    if (items.length) button("Practice ahead", () => next(true,true), quiz, true);
    return;
  }
  last = card.id;
  const prompt = el("div", "", quiz, "prompt");
  const artwork = el("div", "", prompt, "artwork");
  const img = el("img", "", artwork);
  img.alt = card.iconShared ? "Shared " + card.kind.toLowerCase() + " artwork" : card.name + " item icon";
  if (card.kind === "Implants" && !card.iconShared && card.icon.includes("/marathonthegame/images/")) {
    img.onload = () => {
      if (img.naturalWidth / img.naturalHeight >= 1.65) artwork.classList.add("implant-emblem");
    };
  }
  window.loadItemArtwork(img, {
    fallback: card.icon,
    original: card.iconOriginal,
    hd: card.iconHd,
    width: 448,
    onUnavailable: () => {
      artwork.replaceChildren();
      el("span", "Image unavailable", artwork, "art-note");
    }
  });
  if (card.iconShared) el("span", "Shared art", artwork, "art-note");
  const cue = el("div","",prompt);
  el("div", card.kind, cue, "tag");
  const heading = el("h2", card.name, cue);
  heading.tabIndex = -1;
  if (focus) heading.focus();
  el("p", "What does this item do?");
  const matches = shuffle(all.filter(item => item.kind === card.kind && item.id !== card.id));
  const distinct = new Set([card.effect]);
  for (const item of matches) {
    if (distinct.size === 4) break;
    distinct.add(item.effect);
  }
  if (byId("mode").value === "recall" || distinct.size < 2) {
    button("Reveal effect", function reveal() {
      this.remove();
      answered = true;
      showEffect("Compare with your answer");
      button("Missed it", () => grade(false)).focus();
      button("Got it", () => grade(true), quiz, true);
    }, quiz, true);
    return;
  }
  const box = el("div","",quiz,"answers");
  choices = shuffle([...distinct]).map((effect,index) => {
    const choice = button("", () => {
      if (answered) return;
      answered = true;
      choices.forEach(node => {
        node.disabled = true;
        if (node.dataset.effect === card.effect) node.classList.add("right");
      });
      const correct = effect === card.effect;
      if (!correct) choice.classList.add("wrong");
      showEffect(correct ? "Correct" : "Not quite");
      grade(correct, true);
    },box);
    choice.className = "answer";
    choice.dataset.effect = effect;
    el("kbd",String(index+1),choice);
    el("span",effect,choice);
    return choice;
  });
}
function showEffect(title) {
  const feedback = el("div","",quiz,"feedback");
  feedback.setAttribute("role","status");
  el("strong",title,feedback);
  el("p",card.effect,feedback);
  const link = el("a",card.source.includes("marathonwiki.org") ? "Marathon Game Wiki source" : "TauCeti.GG source",feedback);
  link.href = card.source;
  link.target = "_blank";
  link.rel = "noopener";
  if (card.iconSource !== card.source) {
    const art = el("a", " ? Image source", feedback);
    art.href = card.iconSource;
    art.target = "_blank";
    art.rel = "noopener";
  }
  if (card.wiki) {
    const wiki = el("a"," · Marathon Game Wiki",feedback);
    wiki.href = card.wiki;
    wiki.target = "_blank";
    wiki.rel = "noopener";
  }
}
function grade(correct, multipleChoice = false) {
  const streak = correct ? state(card).streak + 1 : 0;
  progress[card.id] = {streak,due: Date.now() + (correct ? day * [1,3,7,14,30][Math.min(streak-1,4)] : 0)};
  if (!correct) cooldown.set(card.id,turn+3);
  try { localStorage.setItem("runner-recall-v1",JSON.stringify(progress)); } catch {}
  if (!multipleChoice) quiz.querySelectorAll("button").forEach(node => node.remove());
  stats();
  button("Next question", () => next(false,true), quiz, true).focus();
}
for (const name of categories) {
  const filter = button(name, () => {
    category = name;
    for (const node of byId("filters").children) node.setAttribute("aria-pressed", String(node.textContent === category));
    next();
  },byId("filters"));
  filter.setAttribute("aria-pressed",String(name === category));
}
byId("mode").onchange = () => next();
byId("coverage").textContent = categories.slice(1).map(kind => all.filter(x => x.kind===kind).length + " " + kind.toLowerCase()).join(" · ") + " • Progress saved in this browser";
document.addEventListener("keydown",event => {
  if (byId("quiz-view")?.hidden || event.altKey || event.ctrlKey || event.metaKey || event.repeat || answered || /INPUT|SELECT|TEXTAREA/.test(event.target.tagName)) return;
  if (/^[1-4]$/.test(event.key)) choices[Number(event.key)-1]?.click();
});
next();


