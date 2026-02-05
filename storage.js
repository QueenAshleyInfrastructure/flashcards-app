// Storage module for Flashcards app
// Functions: loadState(), saveState(), with versioning and safe JSON parse fallback
// State structure: { decks: Array, cardsByDeckId: Record, activeDeckId: string | null }
const STORAGE_KEY = 'flashcardsAppState';
const CURRENT_VERSION = 1;

function safeJsonParse(jsonString, defaultValue) {
    try {
        return JSON.parse(jsonString);
    } catch (e) {
        console.warn('Failed to parse JSON:', e);
        return defaultValue;
    }
}

function loadState() {
    const storedData = localStorage.getItem(STORAGE_KEY);
    if (!storedData) {
        return {
            decks: [],
            cardsByDeckId: {},
            activeDeckId: null,
        };
    }

    const parsedData = safeJsonParse(storedData, null);
    if (!parsedData || parsedData.version !== CURRENT_VERSION) {
        console.warn('Incompatible or corrupted data version. Resetting state.');
        return {
            decks: [],
            cardsByDeckId: {},
            activeDeckId: null,
        };
    }

    return {
        decks: parsedData.decks || [],
        cardsByDeckId: parsedData.cardsByDeckId || {},
        activeDeckId: parsedData.activeDeckId || null,
    };
}

function saveState(state) {
    const dataToStore = {
        version: CURRENT_VERSION,
        decks: state.decks,
        cardsByDeckId: state.cardsByDeckId,
        activeDeckId: state.activeDeckId,
    };

    try {
        const jsonString = JSON.stringify(dataToStore);
        localStorage.setItem(STORAGE_KEY, jsonString);
    } catch (e) {
        console.error('Failed to save state to localStorage:', e);
    }
}