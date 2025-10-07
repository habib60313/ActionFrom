// data.js

// --- Data Keys (UPDATED) ---
export const STORAGE_KEYS = {
    JOBS: 'pranApp_jobs',
    STAFF: 'pranApp_staff',
    VEHICLES: 'pranApp_vehicles',
    ITEMS: 'pranApp_items',
    LOGGED_IN_USER: 'pranApp_loggedInUser',
    // NEW KEY FOR LOAD/UNLOAD ENTRIES
    LOAD_UNLOAD_JOBS: 'pranApp_loadUnloadJobs' 
};

// ... (existing USER_CREDENTIALS and REASONS arrays) ...

// Utility functions (for use within this file)
function getData(key) {
    return JSON.parse(localStorage.getItem(key)) || [];
}

// ... (existing saveData function) ...

// --- FORMULA DATA (Total CTN) ---
// Formula: Total Cartons = Load CTN + Unload CTN
export function calculateTotalCartons(loadCtn, unloadCtn) {
    // Ensure inputs are treated as numbers and default to 0 if invalid
    const load = parseInt(loadCtn) || 0;
    const unload = parseInt(unloadCtn) || 0;
    
    // The requested formula: sum of loaded and unloaded cartons.
    return load + unload; 
}


// Main function to initialize Local Storage
export function initializeLocalStorage() {
    // ... existing initializations for JOBS, STAFF, VEHICLES, ITEMS ...
    
    // Initialize new key if it doesn't exist
    if (!localStorage.getItem(STORAGE_KEYS.LOAD_UNLOAD_JOBS)) {
        localStorage.setItem(STORAGE_KEYS.LOAD_UNLOAD_JOBS, '[]');
    }
}

// ... (rest of the file remains the same)