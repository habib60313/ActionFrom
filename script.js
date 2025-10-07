// script.js

import { initializeLocalStorage, REASONS, STORAGE_KEYS, USER_CREDENTIALS, calculateTotalTonnage } from './data.js';
// ... existing imports ...

// --- PAGE TEMPLATES (Add new templates) ---
const PAGES = {
    // ... existing pages (jobEntry, output, vehicleList, etc.) ...

    // NEW PAGE: Load & Unload Job Entry
    loadUnloadJobEntry: `
        <h2>2.1 Load & Unload Job Entry</h2>
        <form id="loadUnloadJobEntryForm">
            <div class="form-grid">
                <div class="form-group">
                    <label for="loadUnloadDate">Date:</label>
                    <input type="date" id="loadUnloadDate" required>
                </div>
                <div class="form-group">
                    <label for="loadUnloadVehicleNumber">Vehicle Number:</label>
                    <input type="text" id="loadUnloadVehicleNumber" list="vehicleListLoadUnload" required>
                    <datalist id="vehicleListLoadUnload"></datalist>
                    <div id="vehicleInfoLoadUnload" class="info-display"></div>
                </div>
                <div class="form-group">
                    <label for="loadUnloadGP">GP (Gate Pass) No.:</label>
                    <input type="text" id="loadUnloadGP" required>
                </div>
                <div class="form-group">
                    <label for="loadUnloadShift">Shift:</label>
                    <select id="loadUnloadShift" required>
                        <option value="">Select Shift</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="G">G</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="loadCtn">Load CTN (Cartons):</label>
                    <input type="number" id="loadCtn" min="0" value="0" required>
                </div>
                <div class="form-group">
                    <label for="unloadCtn">Unload CTN (Cartons):</label>
                    <input type="number" id="unloadCtn" min="0" value="0" required>
                </div>
                <div class="form-group">
                    <label for="loadUnloadStaffId">Staff ID:</label>
                    <input type="text" id="loadUnloadStaffId" list="staffIdListLoadUnload" required>
                    <datalist id="staffIdListLoadUnload"></datalist>
                    <div id="staffInfoLoadUnload" class="info-display"></div>
                </div>
            </div>
            <p id="totalTonnageInfo" style="font-weight: bold; margin-top: 10px;">Total Tonnage: 0.00 MT</p>
            <button type="submit" style="margin-top: 20px;">Save Load/Unload Entry</button>
            <p id="loadUnloadJobEntryMessage" style="margin-top: 10px;"></p>
        </form>
    `,

    // NEW PAGE: Load & Unload Report
    loadUnloadReport: `
        <h2>2.2 Load & Unload Report</h2>
        <form id="loadUnloadReportForm">
            <div class="form-grid">
                <div class="form-group">
                    <label for="luReportFromDate">From Date:</label>
                    <input type="date" id="luReportFromDate" required>
                </div>
                <div class="form-group">
                    <label for="luReportToDate">To Date:</label>
                    <input type="date" id="luReportToDate" required>
                </div>
                <div class="form-group">
                    <label for="luReportShift">Shift:</label>
                    <select id="luReportShift">
                        <option value="">All Shifts</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="G">G</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="luReportStaffId">Staff ID (Optional):</label>
                    <input type="text" id="luReportStaffId" list="staffIdListLUReport">
                    <datalist id="staffIdListLUReport"></datalist>
                </div>
            </div>
            <button type="button" id="showLUReportBtn" style="margin-top: 20px;">Show Report</button>
            <button type="button" id="exportLUExcelBtn" style="margin-top: 20px; margin-left: 10px;">Export to Excel</button>
            <p id="loadUnloadReportMessage" style="margin-top: 10px;"></p>
        </form>
        <div id="loadUnloadReportOutput" style="margin-top: 20px;"></div>
    `
};

// ... existing utility functions (getData, saveData, lookupStaff, lookupVehicle, etc.) ...

// --- ROUTING & SETUP (Update setupRouting) ---

function setupRouting() {
    const pageContainer = document.getElementById('page-container');
    const menuItems = document.querySelectorAll('.menu-item');
    const menuParents = document.querySelectorAll('.menu-parent');

    // 1. Setup Parent Menu Toggle
    menuParents.forEach(parent => {
        parent.addEventListener('click', () => {
            // Remove active from previous parent and sub-menu
            document.querySelectorAll('.menu-parent.active').forEach(el => el.classList.remove('active'));
            document.querySelectorAll('.submenu.active').forEach(el => el.classList.remove('active'));

            // Set active on new parent and sub-menu
            parent.classList.add('active');
            const submenu = parent.nextElementSibling;
            if (submenu && submenu.classList.contains('submenu')) {
                submenu.classList.add('active');
            }
        });
    });

    // 2. Setup Submenu Item Click
    menuItems.forEach(item => {
        if (!item.classList.contains('menu-parent')) {
            item.addEventListener('click', () => {
                const page = item.getAttribute('data-page');

                // Update active state for sub-menu items
                document.querySelectorAll('.submenu .menu-item').forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                
                loadPage(page);
            });
        }
    });

    // Initialize: Ensure the correct initial state for the new menu structure
    // Check which parent menu contains the initially active item and make it/its submenu active
    const initialActiveItem = document.querySelector('.submenu .menu-item.active');
    if (initialActiveItem) {
        let currentElement = initialActiveItem.parentElement;
        while (currentElement && !currentElement.classList.contains('sidebar')) {
            if (currentElement.classList.contains('submenu')) {
                currentElement.classList.add('active');
                const parent = currentElement.previousElementSibling;
                if (parent && parent.classList.contains('menu-parent')) {
                    parent.classList.add('active');
                }
                break;
            }
            currentElement = currentElement.parentElement;
        }
    }
}

// ... (existing loadPage function) ...

// --- NEW LOAD/UNLOAD JOB ENTRY FUNCTIONS ---

function displayLoadUnloadJobEntry() {
    // Populate datalists for Staff and Vehicle
    populateDatalist('vehicleListLoadUnload', getData(STORAGE_KEYS.VEHICLES), 'code');
    populateDatalist('staffIdListLoadUnload', getData(STORAGE_KEYS.STAFF), 'staffId');

    const vehicleInput = document.getElementById('loadUnloadVehicleNumber');
    const staffInput = document.getElementById('loadUnloadStaffId');
    const loadCtnInput = document.getElementById('loadCtn');
    const unloadCtnInput = document.getElementById('unloadCtn');
    const tonnageInfo = document.getElementById('totalTonnageInfo');

    function updateTonnage() {
        const load = parseInt(loadCtnInput.value) || 0;
        const unload = parseInt(unloadCtnInput.value) || 0;
        const tonnage = calculateTotalTonnage(load, unload);
        tonnageInfo.textContent = `Total Tonnage: ${tonnage} MT`;
    }

    // Event listeners for info display
    vehicleInput.addEventListener('input', () => lookupVehicle(vehicleInput.value, 'vehicleInfoLoadUnload'));
    staffInput.addEventListener('input', () => lookupStaff(staffInput.value, 'staffInfoLoadUnload'));

    // Event listeners for tonnage calculation
    loadCtnInput.addEventListener('input', updateTonnage);
    unloadCtnInput.addEventListener('input', updateTonnage);

    // Initial tonnage calculation
    updateTonnage();

    document.getElementById('loadUnloadJobEntryForm').addEventListener('submit', saveLoadUnloadJob);
}

function saveLoadUnloadJob(event) {
    event.preventDefault();
    const messageEl = document.getElementById('loadUnloadJobEntryMessage');
    messageEl.textContent = '';

    const date = document.getElementById('loadUnloadDate').value;
    const vehicleNumber = document.getElementById('loadUnloadVehicleNumber').value;
    const gp = document.getElementById('loadUnloadGP').value;
    const shift = document.getElementById('loadUnloadShift').value;
    const loadCtn = parseInt(document.getElementById('loadCtn').value);
    const unloadCtn = parseInt(document.getElementById('unloadCtn').value);
    const staffId = document.getElementById('loadUnloadStaffId').value;
    
    const staff = lookupStaff(staffId);
    const vehicle = lookupVehicle(vehicleNumber);
    const totalTonnage = calculateTotalTonnage(loadCtn, unloadCtn);

    if (!staff.name) {
        messageEl.textContent = 'Error: Invalid Staff ID.';
        return;
    }
    if (!vehicle.type) {
        messageEl.textContent = 'Error: Invalid Vehicle Number.';
        return;
    }

    const loggedInUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGGED_IN_USER));
    if (!loggedInUser) {
        messageEl.textContent = 'Error: No user logged in.';
        return;
    }

    const newJob = {
        id: Date.now(),
        date: date,
        vehicleNumber: vehicleNumber,
        gp: gp,
        shift: shift,
        loadCtn: loadCtn,
        unloadCtn: unloadCtn,
        totalTonnage: totalTonnage,
        staffId: staffId,
        staffName: staff.name,
        submittedByStaffId: loggedInUser.staffId, // Required field for report
        submittedByStaffName: loggedInUser.name,
        timestamp: new Date().toISOString()
    };

    const jobs = getData(STORAGE_KEYS.LOAD_UNLOAD_JOBS);
    jobs.push(newJob);
    saveData(STORAGE_KEYS.LOAD_UNLOAD_JOBS, jobs);

    messageEl.textContent = 'Load/Unload Entry successfully saved!';
    document.getElementById('loadUnloadJobEntryForm').reset();
    document.getElementById('vehicleInfoLoadUnload').textContent = '';
    document.getElementById('staffInfoLoadUnload').textContent = '';
    document.getElementById('totalTonnageInfo').textContent = 'Total Tonnage: 0.00 MT';
}

// --- NEW LOAD/UNLOAD REPORT FUNCTIONS ---

function displayLoadUnloadReport() {
    // Populate datalist for Staff ID search
    populateDatalist('staffIdListLUReport', getData(STORAGE_KEYS.STAFF), 'staffId');

    document.getElementById('showLUReportBtn').addEventListener('click', showLoadUnloadReport);
    document.getElementById('exportLUExcelBtn').addEventListener('click', exportLoadUnloadReportToExcel);
}

function showLoadUnloadReport() {
    const fromDate = document.getElementById('luReportFromDate').value;
    const toDate = document.getElementById('luReportToDate').value;
    const shiftFilter = document.getElementById('luReportShift').value;
    const staffIdFilter = document.getElementById('luReportStaffId').value.trim();
    const outputEl = document.getElementById('loadUnloadReportOutput');
    const messageEl = document.getElementById('loadUnloadReportMessage');
    outputEl.innerHTML = '';
    messageEl.textContent = '';

    if (!fromDate || !toDate) {
        messageEl.textContent = 'Please select both From Date and To Date.';
        return;
    }

    const allJobs = getData(STORAGE_KEYS.LOAD_UNLOAD_JOBS);
    const filteredJobs = allJobs.filter(job => {
        const jobDate = new Date(job.date);
        const start = new Date(fromDate);
        const end = new Date(toDate);
        
        // Adjust end date to include the whole day
        end.setDate(end.getDate() + 1); 

        const dateMatch = jobDate >= start && jobDate < end;
        const shiftMatch = !shiftFilter || job.shift === shiftFilter;
        const staffMatch = !staffIdFilter || job.staffId === staffIdFilter;
        
        return dateMatch && shiftMatch && staffMatch;
    }).sort((a, b) => new Date(a.date) - new Date(b.date)); // Sort by date

    if (filteredJobs.length === 0) {
        messageEl.textContent = 'No Load/Unload entries found for the selected criteria.';
        return;
    }

    // Generate HTML table
    let tableHTML = `
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Vehicle No.</th>
                    <th>GP No.</th>
                    <th>Shift</th>
                    <th>Load CTN</th>
                    <th>Unload CTN</th>
                    <th>Total Tonnage (MT)</th>
                    <th>Staff ID</th>
                    <th>Staff Name</th>
                    <th>Submitted By (ID)</th>
                    <th>Submitted By (Name)</th>
                </tr>
            </thead>
            <tbody>
    `;

    filteredJobs.forEach(job => {
        tableHTML += `
            <tr>
                <td>${job.date}</td>
                <td>${job.vehicleNumber}</td>
                <td>${job.gp}</td>
                <td>${job.shift}</td>
                <td>${job.loadCtn}</td>
                <td>${job.unloadCtn}</td>
                <td>${job.totalTonnage}</td>
                <td>${job.staffId}</td>
                <td>${job.staffName}</td>
                <td>${job.submittedByStaffId}</td>
                <td>${job.submittedByStaffName}</td>
            </tr>
        `;
    });

    tableHTML += '</tbody></table>';
    outputEl.innerHTML = tableHTML;
    messageEl.textContent = `Found ${filteredJobs.length} entries.`;
}

function exportLoadUnloadReportToExcel() {
    const outputEl = document.getElementById('loadUnloadReportOutput');
    const messageEl = document.getElementById('loadUnloadReportMessage');

    if (outputEl.querySelector('table')) {
        const table = outputEl.querySelector('table');
        const filename = 'Load_Unload_Report.xls';
        
        // Simple XLS export from HTML table
        const html = table.outerHTML;
        const uri = 'data:application/vnd.ms-excel;base64,';
        const template = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head></head><body><table>{table}</table></body></html>';
        const base64 = s => window.btoa(unescape(encodeURIComponent(s)));
        const format = (s, c) => s.replace(/{(\w+)}/g, (m, p) => c[p]);

        const ctx = {
            worksheet: 'LoadUnloadReport' || 'Worksheet',
            table: html
        };

        const link = document.createElement('a');
        link.href = uri + base64(format(template, ctx));
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        messageEl.textContent = 'Report exported to Excel successfully!';

    } else {
        messageEl.textContent = 'Error: No report data to export. Please show the report first.';
    }
}


// CRITICAL: Update global functions to window so they can be called from HTML onclick attributes 
window.deleteVehicle = deleteVehicle;
window.displayVehicleList = displayVehicleList;
window.deleteStaff = deleteStaff;
window.displayStaffList = displayStaffList;
window.deleteItem = deleteItem;
window.displayItemList = displayItemList;
window.lookupStaff = lookupStaff;
window.lookupVehicle = lookupVehicle;

// Add new page display functions to be called by loadPage
window.displayLoadUnloadJobEntry = displayLoadUnloadJobEntry;
window.displayLoadUnloadReport = displayLoadUnloadReport;