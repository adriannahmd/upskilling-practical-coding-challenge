const API_URL = "https://jsonplaceholder.typicode.com/users";
const STORAGE_KEY = "dashboard_saved_favorites_v1";

// ==========================================
// Central Application State (Single Source of Truth)
// ==========================================
const state = {
  items: [],
  favorites: [],
  isLoading: false,
  error: null,
};

// DOM References
const resultsGrid = document.getElementById("results-grid");
const favoritesGrid = document.getElementById("favorites-grid");
const favCounter = document.getElementById("fav-counter");
const statusBanner = document.getElementById("status-banner");
const reloadBtn = document.getElementById("reload-btn");

// ==========================================
// Milestone 4: Browser Persistence (localStorage)
// ==========================================
function saveFavoritesToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.favorites));
  } catch (err) {
    console.error("Failed to save favorites to localStorage:", err);
  }
}

function loadFavoritesFromStorage() {
  try {
    const rawData = localStorage.getItem(STORAGE_KEY);
    if (!rawData) return;

    const parsed = JSON.parse(rawData);
    if (Array.isArray(parsed)) {
      state.favorites = parsed;
    }
  } catch (err) {
    console.error("Corrupted localStorage data; resetting favorites:", err);
    state.favorites = [];
  }
}

// ==========================================
// Milestone 1: Connect to the API
// ==========================================
async function fetchDirectoryItems() {
  state.isLoading = true;
  state.error = null;
  render();

  try {
    const response = await fetch(API_URL);

    // Explicitly check response.ok before parsing JSON
    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    state.items = data;
  } catch (error) {
    state.error = `Unable to load directory items. (${error.message})`;
  } finally {
    state.isLoading = false;
    render();
  }
}

// ==========================================
// Milestone 2: The Data-First Render Pattern
// ==========================================
function createCardHTML(item, isFavorited) {
  return `
    <article class="card" data-id="${item.id}">
      <div>
        <h3>${escapeHTML(item.name)}</h3>
        <p><strong>Company:</strong> ${escapeHTML(item.company?.name || "Independent")}</p>
        <p><strong>Email:</strong> ${escapeHTML(item.email)}</p>
        <p><strong>City:</strong> ${escapeHTML(item.address?.city || "N/A")}</p>
      </div>
      <div class="card-actions">
        ${
          isFavorited
            ? `<button type="button" class="btn btn-danger" data-action="remove" data-id="${item.id}">Remove</button>`
            : `<button type="button" class="btn btn-primary" data-action="save" data-id="${item.id}">Save</button>`
        }
      </div>
    </article>
  `;
}

function render() {
  // 1. Render Status Banner (Loading or Error)
  if (state.isLoading) {
    statusBanner.className = "status-banner loading";
    statusBanner.textContent = "Loading directory resources...";
  } else if (state.error) {
    statusBanner.className = "status-banner error";
    statusBanner.textContent = state.error;
  } else {
    statusBanner.className = "status-banner";
    statusBanner.textContent = "";
  }

  // 2. Strictly synchronize favorites badge with state.favorites.length
  favCounter.textContent = state.favorites.length;

  // 3. Render Saved Favorites Grid
  if (state.favorites.length === 0) {
    favoritesGrid.innerHTML = `<p class="empty-state">No favorites saved yet. Click "Save" on any item below.</p>`;
  } else {
    favoritesGrid.innerHTML = state.favorites
      .map((favItem) => createCardHTML(favItem, true))
      .join("");
  }

  // 4. Render API Results Grid
  const favoriteIds = new Set(state.favorites.map((fav) => fav.id));

  if (!state.isLoading && state.items.length === 0 && !state.error) {
    resultsGrid.innerHTML = `<p class="empty-state">No items found.</p>`;
  } else {
    resultsGrid.innerHTML = state.items
      .map((item) => createCardHTML(item, favoriteIds.has(item.id)))
      .join("");
  }
}

// ==========================================
// Milestone 3: Add & Remove Favorites (Event Delegation)
// ==========================================
function addFavorite(id) {
  const alreadySaved = state.favorites.some((fav) => fav.id === id);
  if (alreadySaved) return;

  const itemToAdd = state.items.find((item) => item.id === id);
  if (!itemToAdd) return;

  state.favorites = [...state.favorites, itemToAdd];
  saveFavoritesToStorage();
  render();
}

function removeFavorite(id) {
  state.favorites = state.favorites.filter((fav) => fav.id !== id);
  saveFavoritesToStorage();
  render();
}

// Single delegated listener on <main> handles all Save/Remove buttons across both grids
document.querySelector("main").addEventListener("click", (event) => {
  const actionBtn = event.target.closest("button[data-action]");
  if (!actionBtn) return;

  const action = actionBtn.dataset.action;
  const itemId = Number(actionBtn.dataset.id);

  if (action === "save") {
    addFavorite(itemId);
  } else if (action === "remove") {
    removeFavorite(itemId);
  }
});

reloadBtn.addEventListener("click", fetchDirectoryItems);

// Utility to prevent XSS when injecting API strings into template literals
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ==========================================
// Application Bootstrap / Startup Sequence
// ==========================================
function init() {
  loadFavoritesFromStorage(); // Rehydrate state.favorites from localStorage
  render();                   // Immediately render rehydrated favorites & counter
  fetchDirectoryItems();      // Fetch live data from REST API
}

init();