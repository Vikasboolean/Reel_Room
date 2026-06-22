const grid = document.querySelector("#movie-grid");
const status = document.querySelector("#status");
const form = document.querySelector("#search-form");
const input = document.querySelector("#search-input");
const loadMore = document.querySelector("#load-more");
const modal = document.querySelector("#player-modal");
const player = document.querySelector("#player");
const heroReel = document.querySelector("#hero-reel");
const relatedList = document.querySelector("#related-list");
const relatedMore = document.querySelector("#related-more");
const playerSearchForm = document.querySelector("#player-search-form");
const playerSearchInput = document.querySelector("#player-search-input");
const playerSearchBox = document.querySelector(".player-search-box");
let query = "full movie official";
let nextPageToken = null;
let loading = false;
let currentItems = [];
let activeVideoId = null;
let relatedQuery = query;
let relatedNextPageToken = null;

const decode = (value = "") => {
  const area = document.createElement("textarea");
  area.innerHTML = value;
  return area.value;
};

function skeletons() {
  grid.innerHTML = Array.from({ length: 8 }, () => '<div class="skeleton"></div>').join("");
}

function card(item) {
  const article = document.createElement("article");
  article.className = "card";
  article.tabIndex = 0;
  article.setAttribute("role", "button");
  article.setAttribute("aria-label", `Play ${decode(item.title)}`);
  article.innerHTML = `
    <div class="poster"><img loading="lazy" alt="" src="${item.thumbnail}"><span class="play">▶</span></div>
    <h3></h3><div class="meta"><span></span><span>${new Date(item.publishedAt).getFullYear()}</span></div>`;
  article.querySelector("h3").textContent = decode(item.title);
  article.querySelector(".meta span").textContent = item.channel;
  const open = () => openPlayer(item);
  article.addEventListener("click", open);
  article.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") open(); });
  return article;
}

function updateHeroReel(items) {
  const images = items.filter((item) => item.thumbnail);
  if (!images.length) return;
  const loop = [...images, ...images];
  heroReel.replaceChildren(...loop.map((item) => {
    const image = document.createElement("img");
    image.src = item.thumbnail;
    image.alt = "";
    image.loading = "eager";
    return image;
  }));
}

async function search({ append = false } = {}) {
  if (loading) return;
  loading = true;
  status.textContent = append ? "Loading more…" : "Searching YouTube…";
  loadMore.hidden = true;
  if (!append) skeletons();
  const params = new URLSearchParams({ q: query });
  if (append && nextPageToken) params.set("pageToken", nextPageToken);
  try {
    const response = await fetch(`/api/search?${params}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Search failed.");
    if (!append) grid.innerHTML = "";
    if (!append) updateHeroReel(data.items);
    currentItems = append ? [...currentItems, ...data.items] : data.items;
    data.items.forEach((item) => grid.append(card(item)));
    nextPageToken = data.nextPageToken;
    relatedQuery = query;
    relatedNextPageToken = nextPageToken;
    status.textContent = data.items.length ? "" : "No movies found. Try another search.";
    loadMore.hidden = !nextPageToken;
  } catch (error) {
    if (!append) grid.innerHTML = "";
    status.textContent = error.message;
  } finally { loading = false; }
}

function openPlayer(item) {
  const opening = modal.hidden;
  activeVideoId = item.id;
  player.src = `https://www.youtube-nocookie.com/embed/${item.id}?autoplay=1&rel=0`;
  document.querySelector("#player-title").textContent = decode(item.title);
  document.querySelector("#player-channel").textContent = item.channel;
  renderRelated(item.id);
  modal.hidden = false;
  document.body.style.overflow = "hidden";
  if (opening) modal.querySelector(".close").focus();
}

function renderRelated(activeId) {
  const related = currentItems.filter((item) => item.id !== activeId).slice(0, 30);
  relatedList.replaceChildren(...related.map((item) => {
    const button = document.createElement("button");
    button.className = "related-video";
    button.type = "button";
    button.innerHTML = `<img loading="lazy" alt=""><span class="related-copy"><strong></strong><small></small></span>`;
    button.querySelector("img").src = item.thumbnail;
    button.querySelector("strong").textContent = decode(item.title);
    button.querySelector("small").textContent = item.channel;
    button.addEventListener("click", () => openPlayer(item));
    return button;
  }));
  relatedMore.hidden = !relatedNextPageToken;
}

async function searchFromPlayer(value) {
  const submit = playerSearchForm.querySelector("button");
  submit.disabled = true;
  submit.textContent = "Searching…";
  relatedList.innerHTML = '<p class="related-message">Finding movies…</p>';
  try {
    const params = new URLSearchParams({ q: `${value} full movie` });
    const response = await fetch(`/api/search?${params}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Search failed.");
    currentItems = data.items;
    relatedQuery = `${value} full movie`;
    relatedNextPageToken = data.nextPageToken;
    renderRelated(activeVideoId);
    if (!data.items.length) relatedList.innerHTML = '<p class="related-message">No videos found. Try another title.</p>';
  } catch (error) {
    relatedList.replaceChildren();
    const message = document.createElement("p");
    message.className = "related-message";
    message.textContent = error.message;
    relatedList.append(message);
  } finally {
    submit.disabled = false;
    submit.textContent = "Search";
  }
}

async function loadMoreRelated() {
  if (!relatedNextPageToken) return;
  relatedMore.disabled = true;
  const label = relatedMore.firstChild;
  const oldLabel = label.textContent;
  label.textContent = "Loading more… ";
  try {
    const params = new URLSearchParams({ q: relatedQuery, pageToken: relatedNextPageToken });
    const response = await fetch(`/api/search?${params}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load more videos.");
    const knownIds = new Set(currentItems.map((item) => item.id));
    currentItems.push(...data.items.filter((item) => !knownIds.has(item.id)));
    relatedNextPageToken = data.nextPageToken;
    renderRelated(activeVideoId);
  } catch (error) {
    label.textContent = "Try again — ";
    relatedMore.title = error.message;
  } finally {
    relatedMore.disabled = false;
    if (label.textContent === "Loading more… ") label.textContent = oldLabel;
  }
}

function closePlayer() {
  modal.hidden = true;
  player.src = "";
  document.body.style.overflow = "";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = input.value.trim();
  if (!value) return;
  query = `${value} full movie`;
  document.querySelectorAll(".chip").forEach((chip) => chip.classList.remove("active"));
  document.querySelector("#catalog").scrollIntoView();
  search();
});
document.querySelectorAll(".chip").forEach((chip) => chip.addEventListener("click", () => {
  document.querySelectorAll(".chip").forEach((item) => item.classList.toggle("active", item === chip));
  query = chip.dataset.query;
  search();
}));
document.querySelector("#explore-button").addEventListener("click", () => document.querySelector("#catalog").scrollIntoView());
document.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closePlayer));
document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !modal.hidden) closePlayer(); });
loadMore.addEventListener("click", () => search({ append: true }));
playerSearchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const value = playerSearchInput.value.trim();
  if (value) searchFromPlayer(value);
});
playerSearchBox.addEventListener("click", () => playerSearchInput.focus());
relatedMore.addEventListener("click", loadMoreRelated);

search();
