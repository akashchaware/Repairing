const statuses = [
  "Request Submitted",
  "Pickup Assigned",
  "Device Picked Up",
  "Under Diagnosis",
  "Quotation Sent",
  "Waiting Approval",
  "Repair In Progress",
  "Quality Check",
  "Ready for Delivery",
  "Delivered",
  "Closed"
];

const storageKey = "repairingmaster-state-v3";
const ownerCommissionRate = 0.10;

const portalAccess = {
  service: ["customer", "marketplace"],
  marketplace: ["marketplace"],
  technician: ["technician"],
  repairmaster: ["repairmaster", "marketplace"],
  coordinator: ["coordinator", "customer"],
  admin: ["customer", "coordinator", "technician", "repairmaster", "admin", "marketplace"]
};

const portalLanding = {
  service: "customer",
  marketplace: "marketplace",
  technician: "technician",
  repairmaster: "repairmaster",
  coordinator: "coordinator",
  admin: "admin"
};

const portalNames = {
  service: "Customer Access",
  marketplace: "Device on sell",
  technician: "Technician Portal",
  repairmaster: "RepairMaster Portal",
  coordinator: "Coordinator Portal",
  admin: "Admin Portal"
};

const initialMarketplace = [
  { model: "iPhone 13 Pro", grade: "A+", price: 45999, warranty: "12 months", owner: "FixHub Andheri" },
  { model: "Galaxy S23 Ultra", grade: "A", price: 41999, warranty: "9 months", owner: "TechCare Koramangala" },
  { model: "Pixel 8", grade: "B", price: 28999, warranty: "6 months", owner: "Prime Mobile Lab Noida" },
  { model: "OnePlus 12", grade: "A", price: 37999, warranty: "9 months", owner: "FixHub Andheri" },
  { model: "iPhone 12", grade: "C", price: 21999, warranty: "3 months", owner: "TechCare Koramangala" },
  { model: "Galaxy Z Flip 5", grade: "B", price: 39999, warranty: "6 months", owner: "Prime Mobile Lab Noida" },
  { model: "Xiaomi 14", grade: "A+", price: 34999, warranty: "12 months", owner: "FixHub Andheri" },
  { model: "iPad Mini", grade: "A", price: 32999, warranty: "9 months", owner: "TechCare Koramangala" }
];

const defaultState = {
  activeView: "customer",
  activePortal: null,
  activeRequestId: "RM-1024",
  applications: [
    { name: "Ravi Kumar", role: "Technician", location: "Mumbai West", status: "Approved" },
    { name: "FixHub Andheri", role: "RepairMaster", location: "Mumbai West", status: "Approved" },
    { name: "Ananya Rao", role: "Coordinator", location: "Mumbai West", status: "Pending" }
  ],
  marketplace: initialMarketplace,
  requests: [
    {
      id: "RM-1024",
      customer: "Priya Sharma",
      brand: "Apple",
      model: "iPhone 14 Pro",
      issue: "Screen damage",
      address: "Bandra West, Mumbai, Maharashtra",
      statusIndex: 3,
      pickupTech: "Ravi - Mumbai West",
      repairPartner: "FixHub Andheri",
      quoteAmount: 7999,
      quoteApproved: false,
      paymentStatus: "Pending",
      otpVerified: false,
      checks: { accepted: true, otp: false, photos: false, handover: false, delivery: false }
    },
    {
      id: "RM-1025",
      customer: "Aarav Mehta",
      brand: "Samsung",
      model: "Galaxy S24",
      issue: "Battery issue",
      address: "Indiranagar, Bengaluru, Karnataka",
      statusIndex: 5,
      pickupTech: "Arjun - Bengaluru Central",
      repairPartner: "TechCare Koramangala",
      quoteAmount: 4299,
      quoteApproved: false,
      paymentStatus: "Pending",
      otpVerified: true,
      checks: { accepted: true, otp: true, photos: true, handover: true, delivery: false }
    },
    {
      id: "RM-1026",
      customer: "Neha Verma",
      brand: "Google",
      model: "Pixel 9",
      issue: "Charging port fault",
      address: "Sector 62, Noida, Uttar Pradesh",
      statusIndex: 8,
      pickupTech: "Imran - Delhi NCR",
      repairPartner: "Prime Mobile Lab Noida",
      quoteAmount: 5999,
      quoteApproved: true,
      paymentStatus: "Pending",
      otpVerified: true,
      checks: { accepted: true, otp: true, photos: true, handover: true, delivery: false }
    }
  ]
};

const inventory = [
  { part: "iPhone 14 Pro OLED", stock: 8, health: "Available" },
  { part: "Samsung S24 Battery", stock: 3, health: "Low stock" },
  { part: "USB-C Charging Flex", stock: 19, health: "Available" },
  { part: "Water Damage Kit", stock: 6, health: "Available" }
];

const vendors = [
  { name: "FixHub Andheri", score: "96%", jobs: 42 },
  { name: "TechCare Koramangala", score: "91%", jobs: 35 },
  { name: "Prime Mobile Lab Noida", score: "89%", jobs: 29 }
];

let state = loadState();
let marketFilter = "All";

function loadState() {
  const stored = localStorage.getItem(storageKey);
  if (!stored) return structuredClone(defaultState);

  try {
    return normalizeState(JSON.parse(stored));
  } catch {
    return structuredClone(defaultState);
  }
}

function normalizeState(source) {
  return {
    ...structuredClone(defaultState),
    ...source,
    applications: source.applications || structuredClone(defaultState.applications),
    marketplace: source.marketplace || structuredClone(defaultState.marketplace),
    requests: source.requests || structuredClone(defaultState.requests)
  };
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify(state));
}

function formatCurrency(amount) {
  return `INR ${Number(amount || 0).toLocaleString("en-IN")}`;
}

function commissionFor(price) {
  return Math.round(Number(price || 0) * ownerCommissionRate);
}

function activeRequest() {
  return state.requests.find((request) => request.id === state.activeRequestId) || state.requests[0];
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function allowedViews() {
  return portalAccess[state.activePortal] || [];
}

function switchView(view) {
  const allowed = allowedViews();
  const nextView = allowed.length && !allowed.includes(view) ? allowed[0] : view;
  state.activeView = nextView;

  document.querySelectorAll(".view").forEach((panel) => {
    panel.classList.toggle("active", panel.id === nextView);
  });

  const titles = {
    customer: "Customer App",
    coordinator: "Coordinator Dashboard",
    technician: "Technician App",
    repairmaster: "RepairMaster Portal",
    admin: "Admin Console",
    marketplace: "Device on sell"
  };

  document.getElementById("operationSelect").value = nextView;
  document.getElementById("pageTitle").textContent = titles[nextView];
  document.getElementById("advanceStatus").classList.toggle("hidden", ["marketplace", "admin"].includes(nextView));
  document.querySelector(".status-strip").classList.toggle("hidden", ["marketplace", "admin"].includes(nextView));
  saveState();
}

function applyPortalAccess() {
  const allowed = allowedViews();
  const select = document.getElementById("operationSelect");
  Array.from(select.options).forEach((option) => {
    option.hidden = allowed.length > 0 && !allowed.includes(option.value);
    option.disabled = option.hidden;
  });
  document.getElementById("portalEyebrow").textContent = `${portalNames[state.activePortal] || "Portal"} - India operations`;
}

function loginPortal(portal) {
  state.activePortal = portal;
  state.activeView = portalLanding[portal];
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  applyPortalAccess();
  renderAll();
  showToast(`${portalNames[portal]} opened`);
}

function logoutPortal() {
  state.activePortal = null;
  saveState();
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("loginScreen").classList.remove("hidden");
}

function renderProgress() {
  const request = activeRequest();
  document.getElementById("statusText").textContent = statuses[request.statusIndex];
  document.getElementById("progressTrack").innerHTML = statuses.map((status, index) => {
    const className = index < request.statusIndex ? "step done" : index === request.statusIndex ? "step current" : "step";
    return `<span class="${className}" data-label="${status}"></span>`;
  }).join("");
}

function renderCustomer() {
  const request = activeRequest();
  document.getElementById("activeRequestLabel").textContent = request.id;
  document.getElementById("activeRequestMeta").textContent = `${request.model} - ${request.issue}`;
  document.getElementById("deviceTitle").textContent = request.model;
  document.getElementById("deviceIssue").textContent = `${request.issue}, pickup from ${request.address}`;
  document.getElementById("quoteAmount").textContent = formatCurrency(request.quoteAmount);
  document.getElementById("quoteStatus").textContent = request.quoteApproved ? "Quotation approved, repair can proceed" : "Waiting for customer approval";
  document.getElementById("approveQuote").disabled = request.quoteApproved;
  document.getElementById("approveQuote").textContent = request.quoteApproved ? "Approved" : "Approve";

  document.getElementById("customerTimeline").innerHTML = statuses.map((status, index) => {
    const stateClass = index < request.statusIndex ? "done" : index === request.statusIndex ? "current" : "";
    const note = index < request.statusIndex ? "Completed" : index === request.statusIndex ? "Current step" : "Upcoming";
    return `
      <div class="timeline-item ${stateClass}">
        <span class="timeline-dot"></span>
        <div><strong>${status}</strong><br><span>${note}</span></div>
      </div>
    `;
  }).join("");
}

function renderCoordinator() {
  document.getElementById("openTickets").textContent = state.requests.filter((request) => request.statusIndex < statuses.length - 1).length;
  document.getElementById("revenueMetric").textContent = formatCurrency(state.requests.reduce((sum, request) => sum + request.quoteAmount, 0));
  document.getElementById("requestList").innerHTML = state.requests.map((request) => `
    <button class="request-row" data-request="${request.id}">
      <div>
        <h3>${request.id} - ${request.model}</h3>
        <p>${request.customer} | ${request.issue} | ${request.repairPartner}</p>
      </div>
      <span class="status-pill">${statuses[request.statusIndex]}</span>
    </button>
  `).join("");

  document.querySelectorAll(".request-row").forEach((row) => {
    row.addEventListener("click", () => {
      state.activeRequestId = row.dataset.request;
      syncAssignmentFields();
      renderAll();
      showToast(`${state.activeRequestId} selected`);
    });
  });

  syncAssignmentFields();
}

function syncAssignmentFields() {
  const request = activeRequest();
  document.getElementById("pickupTech").value = request.pickupTech;
  document.getElementById("repairPartner").value = request.repairPartner;
}

function renderTechnician() {
  const request = activeRequest();
  document.getElementById("techJobTitle").textContent = `${request.statusIndex >= 8 ? "Delivery" : "Pickup"} ${request.id}`;
  document.getElementById("techJobMeta").textContent = `${request.customer} | ${request.address} | ${request.model}`;
  const checks = [
    ["accepted", "Technician accepted job"],
    ["otp", "Customer OTP verified"],
    ["photos", "Device photos captured"],
    ["handover", "Device handed to RepairMaster"],
    ["delivery", "Delivery confirmation"]
  ];

  document.getElementById("techChecklist").innerHTML = checks.map(([key, label]) => `
    <div class="check-item">
      <span>${label}</span>
      <button data-check="${key}">${request.checks[key] ? "Done" : "Mark"}</button>
    </div>
  `).join("");

  document.querySelectorAll("[data-check]").forEach((button) => {
    button.addEventListener("click", () => {
      request.checks[button.dataset.check] = true;
      if (button.dataset.check === "otp") request.otpVerified = true;
      saveState();
      renderAll();
      showToast("Technician checklist updated");
    });
  });
}

function renderRepairMaster() {
  document.getElementById("inventoryList").innerHTML = inventory.map((item) => `
    <div class="inventory-row">
      <div><strong>${item.part}</strong><br><small>${item.stock} units in stock</small></div>
      <span class="status-pill">${item.health}</span>
    </div>
  `).join("");
  updateListingCommission();
}

function renderAdmin() {
  const days = [["Sat", 24], ["Sun", 31], ["Mon", 28], ["Tue", 42], ["Wed", 38], ["Thu", 45], ["Fri", 21]];
  document.getElementById("barChart").innerHTML = days.map(([day, value]) => `
    <div class="bar" style="height:${value * 5}px" title="${value} repairs"><span>${day}</span></div>
  `).join("");

  document.getElementById("vendorList").innerHTML = vendors.map((vendor) => `
    <div class="vendor-row">
      <div><strong>${vendor.name}</strong><br><small>${vendor.jobs} completed jobs</small></div>
      <span class="status-pill">${vendor.score}</span>
    </div>
  `).join("");

  document.getElementById("applicationList").innerHTML = state.applications.map((application) => `
    <div class="vendor-row">
      <div><strong>${application.name}</strong><br><small>${application.role} | ${application.location}</small></div>
      <span class="status-pill">${application.status}</span>
    </div>
  `).join("");
}

function renderMarketplace() {
  const filtered = marketFilter === "All" ? state.marketplace : state.marketplace.filter((item) => item.grade === marketFilter);
  document.getElementById("marketGrid").innerHTML = filtered.map((item) => {
    const commission = commissionFor(item.price);
    const ownerPayout = Number(item.price) - commission;
    return `
      <article class="market-card">
        <div class="product-art"><img class="product-logo" src="logo.png" alt="RepairingMaster listing icon"></div>
        <div class="market-body">
          <span class="grade-pill">Grade ${item.grade}</span>
          <h3>${item.model}</h3>
          <p>${item.owner} uploaded this device. ${item.warranty} warranty, trade-in eligible.</p>
          <div class="commission-line">
            <span>Owner commission 10%</span>
            <strong>${formatCurrency(commission)}</strong>
          </div>
          <div class="commission-line">
            <span>RepairMaster payout</span>
            <strong>${formatCurrency(ownerPayout)}</strong>
          </div>
          <div class="market-footer">
            <strong>${formatCurrency(item.price)}</strong>
            <button data-buy="${item.model}">Buy</button>
          </div>
        </div>
      </article>
    `;
  }).join("");

  document.querySelectorAll("[data-buy]").forEach((button) => {
    button.addEventListener("click", () => showToast(`${button.dataset.buy} added to checkout`));
  });
}

function updateListingCommission() {
  const price = Number(document.getElementById("listingPrice").value || 0);
  document.getElementById("listingCommission").textContent = formatCurrency(commissionFor(price));
}

function renderAll() {
  applyPortalAccess();
  renderProgress();
  renderCustomer();
  renderCoordinator();
  renderTechnician();
  renderRepairMaster();
  renderAdmin();
  renderMarketplace();
  switchView(state.activeView);
}

document.getElementById("operationSelect").addEventListener("change", (event) => switchView(event.target.value));

document.querySelectorAll("[data-portal]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    loginPortal(form.dataset.portal);
  });
});

document.querySelectorAll("[data-employee-role]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const roleKey = form.dataset.employeeRole;
    const roleLabel = roleKey === "repairmaster" ? "RepairMaster" : roleKey.charAt(0).toUpperCase() + roleKey.slice(1);
    const [nameInput, locationSelect] = form.querySelectorAll("input, select");
    state.applications.unshift({
      name: nameInput.value || "New applicant",
      role: roleLabel,
      location: locationSelect.value,
      status: "Pending"
    });
    saveState();
    showToast(`${roleLabel} application submitted for ${locationSelect.value}`);
  });
});

document.getElementById("staffLoginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  loginPortal(document.getElementById("staffRole").value);
});

document.getElementById("logoutButton").addEventListener("click", logoutPortal);

document.getElementById("advanceStatus").addEventListener("click", () => {
  const request = activeRequest();
  request.statusIndex = Math.min(request.statusIndex + 1, statuses.length - 1);
  saveState();
  renderAll();
  showToast(`${request.id} moved to ${statuses[request.statusIndex]}`);
});

document.getElementById("resetDemo").addEventListener("click", () => {
  state = structuredClone(defaultState);
  document.getElementById("loginScreen").classList.remove("hidden");
  document.getElementById("appShell").classList.add("hidden");
  saveState();
  showToast("Demo data reset");
});

document.getElementById("serviceForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const id = `RM-${1024 + state.requests.length}`;
  const request = {
    id,
    customer: "New Customer",
    brand: document.getElementById("brandInput").value,
    model: document.getElementById("modelInput").value || "Unspecified device",
    issue: document.getElementById("issueInput").value,
    address: document.getElementById("addressInput").value || "Pickup address pending",
    statusIndex: 0,
    pickupTech: "Ravi - Mumbai West",
    repairPartner: "FixHub Andheri",
    quoteAmount: 0,
    quoteApproved: false,
    paymentStatus: "Pending",
    otpVerified: false,
    checks: { accepted: false, otp: false, photos: false, handover: false, delivery: false }
  };
  state.requests.unshift(request);
  state.activeRequestId = id;
  saveState();
  renderAll();
  showToast(`${id} created and sent to coordinator`);
});

document.getElementById("approveQuote").addEventListener("click", () => {
  const request = activeRequest();
  request.quoteApproved = true;
  request.statusIndex = Math.max(request.statusIndex, 6);
  saveState();
  renderAll();
  showToast("Quotation approved");
});

document.getElementById("saveAssignments").addEventListener("click", () => {
  const request = activeRequest();
  request.pickupTech = document.getElementById("pickupTech").value;
  request.repairPartner = document.getElementById("repairPartner").value;
  request.statusIndex = Math.max(request.statusIndex, 1);
  saveState();
  renderAll();
  showToast("Assignments saved by location");
});

document.getElementById("verifyOtp").addEventListener("click", () => {
  const request = activeRequest();
  if (document.getElementById("otpInput").value.length !== 4) {
    showToast("Enter the 4-digit customer OTP");
    return;
  }
  request.otpVerified = true;
  request.checks.otp = true;
  request.statusIndex = Math.max(request.statusIndex, 2);
  saveState();
  renderAll();
  showToast("OTP verified and pickup confirmed");
});

document.getElementById("sendQuote").addEventListener("click", () => {
  const request = activeRequest();
  const selectedParts = Array.from(document.querySelectorAll(".parts-grid input:checked"));
  const amount = selectedParts.reduce((sum, item) => sum + Number(item.dataset.cost || 0), 499);
  request.quoteAmount = amount;
  request.statusIndex = Math.max(request.statusIndex, 4);
  saveState();
  renderAll();
  showToast(`Quotation sent for ${formatCurrency(amount)}`);
});

document.getElementById("listingPrice").addEventListener("input", updateListingCommission);

document.getElementById("marketUploadForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const item = {
    model: document.getElementById("listingModel").value || "Refurbished device",
    grade: document.getElementById("listingGrade").value,
    price: Number(document.getElementById("listingPrice").value || 0),
    warranty: document.getElementById("listingWarranty").value,
    owner: activeRequest().repairPartner || "RepairMaster Partner"
  };
  state.marketplace.unshift(item);
  saveState();
  renderAll();
  showToast(`${item.model} uploaded with ${formatCurrency(commissionFor(item.price))} owner commission`);
});

document.querySelectorAll(".segmented button").forEach((button) => {
  button.addEventListener("click", () => {
    marketFilter = button.dataset.grade;
    document.querySelectorAll(".segmented button").forEach((item) => item.classList.toggle("active", item === button));
    renderMarketplace();
  });
});

if (state.activePortal) {
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
}

renderAll();
