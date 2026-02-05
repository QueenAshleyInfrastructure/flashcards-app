// Flashcards App Main Logic
// Initialize state from storage on load
// Deck CRUD: create, edit, delete with modal
// Card CRUD: create, edit, delete with modal
// Study mode: flip card, next/prev, shuffle
// Search/filter cards by keyword (case-insensitive, debounced 300ms)
// Keyboard shortcuts: Space to flip, ArrowLeft/ArrowRight to navigate
// Save state to localStorage on every change

let state = loadState();
let currentCardIndex = 0;
let isFlipped = false;
let editingDeckId = null;
let editingCardId = null;

// DOM Elements
const newDeckBtn = document.getElementById('new-deck-btn');
const deckList = document.getElementById('deck-list');
const deckModal = document.getElementById('deck-modal');
const deckModalTitle = document.getElementById('deck-modal-title');
const deckNameInput = document.getElementById('deck-name-input');
const saveDeckBtn = document.getElementById('save-deck-btn');
const cancelDeckBtn = document.getElementById('cancel-deck-btn');

const deckTitle = document.getElementById('deck-title');
const searchInput = document.getElementById('search-input');
const shuffleBtn = document.getElementById('shuffle-btn');
const newCardBtn = document.getElementById('new-card-btn');
const emptyState = document.getElementById('empty-state');
const cardDisplay = document.getElementById('card-display');
const cardFrontText = document.getElementById('card-front-text');
const cardBackText = document.getElementById('card-back-text');
const studyControls = document.getElementById('study-controls');
const prevBtn = document.getElementById('prev-btn');
const flipBtn = document.getElementById('flip-btn');
const nextBtn = document.getElementById('next-btn');
const cardCounter = document.getElementById('card-counter');

const cardModal = document.getElementById('card-modal');
const cardModalTitle = document.getElementById('card-modal-title');
const cardFrontInput = document.getElementById('card-front-input');
const cardBackInput = document.getElementById('card-back-input');
const saveCardBtn = document.getElementById('save-card-btn');
const cancelCardBtn = document.getElementById('cancel-card-btn');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFileInput = document.getElementById('import-file-input');
const announcer = document.getElementById('announcer');

// Visible debug banner so actions are obvious even if DevTools filters logs
const debugBanner = document.createElement('div');
debugBanner.id = 'debug-banner';
debugBanner.style.position = 'fixed';
debugBanner.style.right = '12px';
debugBanner.style.top = '12px';
debugBanner.style.background = 'rgba(0,0,0,0.7)';
debugBanner.style.color = '#fff';
debugBanner.style.padding = '8px 12px';
debugBanner.style.borderRadius = '6px';
debugBanner.style.zIndex = 2000;
debugBanner.style.fontSize = '13px';
debugBanner.textContent = 'App: initializing...';
document.body.appendChild(debugBanner);

function dbg(msg) {
    try { console.log(msg); } catch(e) {}
    if (debugBanner) debugBanner.textContent = String(msg).slice(0, 200);
    if (announcer) announcer.textContent = String(msg).slice(0, 200);
}

// Diagnostic: log presence of modal buttons
dbg('DOM elements: saveCardBtn=' + !!saveCardBtn + ' cancelCardBtn=' + !!cancelCardBtn + ' saveDeckBtn=' + !!saveDeckBtn + ' cancelDeckBtn=' + !!cancelDeckBtn);

// Add extra pointerdown/click diagnostics to modal buttons to capture events earlier
if (saveCardBtn) {
    saveCardBtn.addEventListener('pointerdown', (e) => {
        dbg('pointerdown on saveCardBtn');
    }, { capture: true });
    saveCardBtn.addEventListener('click', (e) => {
        dbg('click on saveCardBtn (bubbling)');
    }, { capture: false });
}
if (cancelCardBtn) {
    cancelCardBtn.addEventListener('pointerdown', (e) => {
        dbg('pointerdown on cancelCardBtn');
    }, { capture: true });
    cancelCardBtn.addEventListener('click', (e) => {
        dbg('click on cancelCardBtn (bubbling)');
    }, { capture: false });
}

// Utility function to generate unique IDs
function generateId() {
    return '_' + Date.now() + Math.random().toString(36).substr(2, 9);
}

// Render decks in sidebar
function renderDecks() {
    deckList.innerHTML = '';
    state.decks.forEach(deck => {
        const li = document.createElement('li');
        li.textContent = deck.name;
        li.classList.toggle('active', deck.id === state.activeDeckId);
        li.addEventListener('click', () => selectDeck(deck.id));
        
        // Edit/Delete buttons
        const editBtn = document.createElement('button');
        editBtn.textContent = '✏️';
        editBtn.style.marginLeft = '0.5rem';
        editBtn.style.padding = '0.2rem 0.5rem';
        editBtn.type = 'button';
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openEditDeckModal(deck.id);
        });
        
        const delBtn = document.createElement('button');
        delBtn.textContent = '🗑️';
        delBtn.style.marginLeft = '0.3rem';
        delBtn.style.padding = '0.2rem 0.5rem';
        delBtn.type = 'button';
        delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm(`Delete deck "${deck.name}"?`)) {
                deleteDeck(deck.id);
            }
        });
        
        li.appendChild(editBtn);
        li.appendChild(delBtn);
        deckList.appendChild(li);
    });
}

// Select deck
function selectDeck(deckId) {
    state.activeDeckId = deckId;
    saveState(state);
    currentCardIndex = 0;
    isFlipped = false;
    renderCards();
}

// Render cards in main area
function renderCards() {
    const deck = state.decks.find(d => d.id === state.activeDeckId);
    if (!deck) {
        deckTitle.textContent = 'Select a deck';
        emptyState.hidden = false;
        cardDisplay.hidden = true;
        studyControls.hidden = true;
        return;
    }
    
    deckTitle.textContent = deck.name;
    const allCards = state.cardsByDeckId[state.activeDeckId] || [];
    const cards = getVisibleCards();
    
    if (cards.length === 0) {
        emptyState.hidden = false;
        cardDisplay.hidden = true;
        studyControls.hidden = true;
        // Improve empty state messaging
        if (!state.activeDeckId) {
            emptyState.textContent = 'No deck selected. Create a deck to get started.';
        } else if (allCards.length === 0) {
            emptyState.textContent = 'No cards in this deck. Click "+ New Card" to add one.';
        } else {
            emptyState.textContent = 'No cards match your search.';
        }
        if (announcer) announcer.textContent = emptyState.textContent;
        return;
    }
    
    emptyState.hidden = true;
    cardDisplay.hidden = false;
    studyControls.hidden = false;
    
    if (currentCardIndex >= cards.length) currentCardIndex = 0;
    const currentCard = cards[currentCardIndex];
    cardFrontText.textContent = currentCard.front;
    cardBackText.textContent = currentCard.back;
    cardDisplay.classList.toggle('is-flipped', isFlipped);
    cardCounter.textContent = `${currentCardIndex + 1} / ${cards.length}`;
    if (announcer) announcer.textContent = `${deck.name}, card ${currentCardIndex + 1} of ${cards.length}.`;

    // Card toolbar (edit/delete) - create or update
    let toolbar = document.getElementById('card-toolbar');
    if (!toolbar) {
        toolbar = document.createElement('div');
        toolbar.id = 'card-toolbar';
        toolbar.style.display = 'flex';
        toolbar.style.justifyContent = 'center';
        toolbar.style.gap = '0.5rem';
        toolbar.style.marginTop = '1rem';
        cardDisplay.parentNode.appendChild(toolbar);
    }
    toolbar.innerHTML = '';
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Edit Card';
    editBtn.type = 'button';
    editBtn.addEventListener('click', () => openEditCardModal(currentCard.id));

    const delBtn = document.createElement('button');
    delBtn.textContent = 'Delete Card';
    delBtn.type = 'button';
    delBtn.addEventListener('click', () => {
        if (confirm('Delete this card?')) deleteCard(currentCard.id);
    });

    toolbar.appendChild(editBtn);
    toolbar.appendChild(delBtn);
}

// Return list of cards taking search filter into account
function getVisibleCards() {
    const all = state.cardsByDeckId[state.activeDeckId] || [];
    const keyword = (searchInput.value || '').trim().toLowerCase();
    if (!keyword) return all;
    return all.filter(card =>
        card.front.toLowerCase().includes(keyword) ||
        card.back.toLowerCase().includes(keyword)
    );
}

// Delete a card from the active deck
function deleteCard(cardId) {
    const deckId = state.activeDeckId;
    if (!deckId) return;
    state.cardsByDeckId[deckId] = (state.cardsByDeckId[deckId] || []).filter(c => c.id !== cardId);
    // Adjust current index if needed
    const cards = state.cardsByDeckId[deckId] || [];
    if (currentCardIndex >= cards.length) currentCardIndex = Math.max(0, cards.length - 1);
    saveState(state);
    renderCards();
    if (announcer) announcer.textContent = `Card deleted. ${cards.length} cards remain in deck.`;
}

// Deck CRUD
function openNewDeckModal() {
    editingDeckId = null;
    deckModalTitle.textContent = 'New Deck';
    deckNameInput.value = '';
    enableModal(deckModal);
    deckNameInput.focus();
}

function openEditDeckModal(deckId) {
    editingDeckId = deckId;
    const deck = state.decks.find(d => d.id === deckId);
    deckModalTitle.textContent = 'Edit Deck';
    deckNameInput.value = deck.name;
    enableModal(deckModal);
    deckNameInput.focus();
}

function closeDeckModal() {
    dbg('closeDeckModal invoked');
    disableModal(deckModal);
}

// Prevent form submission on Enter key
deckNameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        saveDeck();
    }
});

cardFrontInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        saveCard();
    }
});

// Modal focus trap utilities
function getFocusableElements(container) {
    const selectors = 'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll(selectors)).filter(el => el.offsetParent !== null);
}

function enableModal(modal) {
    // store opener for return-focus
    modal._opener = document.activeElement;
    modal.hidden = false;
    const focusable = getFocusableElements(modal);
    if (focusable.length) focusable[0].focus();

    modal._trapHandler = function(e) {
        if (e.key !== 'Tab') return;
        const focusableEls = getFocusableElements(modal);
        if (!focusableEls.length) return;
        const first = focusableEls[0];
        const last = focusableEls[focusableEls.length - 1];
        if (e.shiftKey) {
            if (document.activeElement === first) {
                e.preventDefault();
                last.focus();
            }
        } else {
            if (document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    };
    document.addEventListener('keydown', modal._trapHandler);

    // close when clicking outside modal-content
    modal._clickOutsideHandler = function(e) {
        if (e.target === modal) {
            disableModal(modal);
        }
    };
    modal.addEventListener('click', modal._clickOutsideHandler);
}

function disableModal(modal) {
    modal.hidden = true;
    if (modal._trapHandler) document.removeEventListener('keydown', modal._trapHandler);
    if (modal._clickOutsideHandler) modal.removeEventListener('click', modal._clickOutsideHandler);
    const opener = modal._opener;
    if (opener && typeof opener.focus === 'function') opener.focus();
    modal._opener = null;
    modal._trapHandler = null;
    modal._clickOutsideHandler = null;
}

function saveDeck() {
    const name = deckNameInput.value.trim();
    if (!name) return;
    dbg('saveDeck invoked: ' + name);
    
    if (editingDeckId) {
        const updatedDecks = state.decks.map(deck =>
            deck.id === editingDeckId ? { ...deck, name } : deck
        );
        state.decks = updatedDecks;
    } else {
        const newDeck = { id: generateId(), name, createdAt: Date.now() };
        state.decks.push(newDeck);
        state.cardsByDeckId[newDeck.id] = [];
        state.activeDeckId = newDeck.id;
    }
    
    saveState(state);
    renderDecks();
    renderCards();
    closeDeckModal();
    if (announcer) announcer.textContent = `Deck ${name} saved.`;
}

function deleteDeck(deckId) {
    state.decks = state.decks.filter(d => d.id !== deckId);
    delete state.cardsByDeckId[deckId];
    if (state.activeDeckId === deckId) {
        state.activeDeckId = state.decks[0]?.id || null;
    }
    saveState(state);
    renderDecks();
    renderCards();
}

// Card CRUD
function openNewCardModal() {
    if (!state.activeDeckId) return;
    editingCardId = null;
    cardModalTitle.textContent = 'New Card';
    cardFrontInput.value = '';
    cardBackInput.value = '';
    enableModal(cardModal);
    cardFrontInput.focus();
}

function openEditCardModal(cardId) {
    editingCardId = cardId;
    const cards = state.cardsByDeckId[state.activeDeckId];
    const card = cards.find(c => c.id === cardId);
    cardModalTitle.textContent = 'Edit Card';
    cardFrontInput.value = card.front;
    cardBackInput.value = card.back;
    enableModal(cardModal);
    cardFrontInput.focus();
}

function closeCardModal() {
    dbg('closeCardModal invoked');
    disableModal(cardModal);
}

function saveCard() {
    const front = cardFrontInput.value.trim();
    const back = cardBackInput.value.trim();
    if (!front || !back) return;
    dbg('saveCard invoked frontLength=' + front.length + ' backLength=' + back.length + ' editing=' + !!editingCardId);
    
    const deckId = state.activeDeckId;
    if (!state.cardsByDeckId[deckId]) {
        state.cardsByDeckId[deckId] = [];
    }
    
    if (editingCardId) {
        state.cardsByDeckId[deckId] = state.cardsByDeckId[deckId].map(card =>
            card.id === editingCardId ? { ...card, front, back, updatedAt: Date.now() } : card
        );
    } else {
        const newCard = { id: generateId(), front, back, updatedAt: Date.now() };
        state.cardsByDeckId[deckId].push(newCard);
        // show the newly created card
        const idx = getVisibleCards().findIndex(c => c.id === newCard.id);
        currentCardIndex = idx === -1 ? 0 : idx;
    }
    
    saveState(state);
    renderCards();
    closeCardModal();
    if (announcer) announcer.textContent = `Card saved. Showing card ${currentCardIndex + 1}.`;
}

// Study mode
function flipCard() {
    isFlipped = !isFlipped;
    renderCards();
}

function nextCard() {
    const cards = getVisibleCards();
    if (cards.length === 0) return;
    currentCardIndex = (currentCardIndex + 1) % cards.length;
    isFlipped = false;
    renderCards();
}

function prevCard() {
    const cards = getVisibleCards();
    if (cards.length === 0) return;
    currentCardIndex = (currentCardIndex - 1 + cards.length) % cards.length;
    isFlipped = false;
    renderCards();
}

function shuffleCards() {
    const cards = state.cardsByDeckId[state.activeDeckId];
    if (!cards || cards.length === 0) return;
    
    // Fisher-Yates shuffle
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    
    currentCardIndex = 0;
    isFlipped = false;
    saveState(state);
    renderCards();
}

// Export current state as JSON file
function exportState() {
    // ensure latest state saved
    saveState(state);
    const payload = localStorage.getItem(STORAGE_KEY) || JSON.stringify({ version: CURRENT_VERSION, decks: state.decks, cardsByDeckId: state.cardsByDeckId, activeDeckId: state.activeDeckId });
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flashcards-export-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    if (announcer) announcer.textContent = 'Export complete.';
}

function handleImportFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(ev) {
        const parsed = safeJsonParse(ev.target.result, null);
        if (!parsed) {
            alert('Invalid JSON file.');
            return;
        }
        if (parsed.version && parsed.version !== CURRENT_VERSION) {
            if (!confirm('Imported data version differs. Continue with import?')) return;
        }
        if (!confirm('Replace current app data with imported data? This cannot be undone.')) return;
        // Basic validation
        state.decks = parsed.decks || [];
        state.cardsByDeckId = parsed.cardsByDeckId || {};
        state.activeDeckId = parsed.activeDeckId || (state.decks[0]?.id || null);
        saveState(state);
        renderDecks();
        renderCards();
        if (announcer) announcer.textContent = 'Import complete.';
    };
    reader.readAsText(file);
    // clear input
    importFileInput.value = '';
}

// Search with debounce
let searchTimeout = null;
function handleSearch() {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        // Reset index so results start at first match
        currentCardIndex = 0;
        renderCards();
    }, 300);
}

// Event listeners
newDeckBtn.addEventListener('click', openNewDeckModal);
saveDeckBtn.addEventListener('click', saveDeck);
cancelDeckBtn.addEventListener('click', closeDeckModal);

newCardBtn.addEventListener('click', openNewCardModal);
saveCardBtn.addEventListener('click', saveCard);
cancelCardBtn.addEventListener('click', closeCardModal);

// export/import
if (exportBtn) exportBtn.addEventListener('click', exportState);
if (importBtn) importBtn.addEventListener('click', () => importFileInput.click());
if (importFileInput) importFileInput.addEventListener('change', handleImportFile);

flipBtn.addEventListener('click', flipCard);
nextBtn.addEventListener('click', nextCard);
prevBtn.addEventListener('click', prevCard);
shuffleBtn.addEventListener('click', shuffleCards);

searchInput.addEventListener('input', handleSearch);

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Don't trigger if typing in input/textarea
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    
    if (e.code === 'Space') {
        e.preventDefault();
        flipCard();
    } else if (e.code === 'ArrowRight') {
        nextCard();
    } else if (e.code === 'ArrowLeft') {
        prevCard();
    }
});

// Modal ESC key support
document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
        if (!deckModal.hidden) closeDeckModal();
        if (!cardModal.hidden) closeCardModal();
    }
});

// Initialize on load
renderDecks();
renderCards();