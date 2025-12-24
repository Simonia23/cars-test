
// ==========================================
// CONFIG & DATA REPOSITORIES (Adapted from adapter.js)
// ==========================================
const BASE_URL = 'https://restaurant.stepprojects.ge/api';

const CAR_BRANDS = [
    { id: 1, name: "Sedan" },
    { id: 2, name: "SUV" },
    { id: 3, name: "Coupe" },
    { id: 4, name: "Luxury" },
    { id: 5, name: "Amphibious" },
    { id: 6, name: "Off-Road" },
    { id: 7, name: "Compact" },
    { id: 8, name: "Accessories" }
];

const CAR_MODELS = [
    "Phantom GT", "Viper X", "Stealth Bomber", "Nebula Cruiser",
    "Velocity 9", "Titanium Rex", "Solaris Eco", "Thunderbird S",
    "Apex Legend", "Horizon Zero", "Quantum Leap", "Cyber Truck 2077"
];

const CAR_IMAGES = [
    "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&q=80&w=600",
    "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600"
];

// ==========================================
// API SERVICES
// ==========================================

async function getCategories() {
    try {
        const response = await fetch(`${BASE_URL}/Categories/GetAll`);
        if (!response.ok) throw new Error('Failed to fetch categories');
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return [];
    }
}

async function getProducts() {
    try {
        const response = await fetch(`${BASE_URL}/Products/GetAll`);
        if (!response.ok) throw new Error('Failed to fetch products');
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return [];
    }
}

async function getFilteredProducts(filters = {}) {
    // API Mapping: Map "Vegetarian" (Eco) and "Spiciness" (Performance)
    const params = new URLSearchParams();
    if (filters.vegeterian !== undefined) params.append('vegeterian', filters.vegeterian);
    if (filters.spiciness !== undefined) params.append('spiciness', filters.spiciness);
    if (filters.categoryId !== undefined) params.append('categoryId', filters.categoryId);

    try {
        const response = await fetch(`${BASE_URL}/Products/GetFiltered?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to filter products');
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return [];
    }
}

// ==========================================
// ADAPTER LOGIC (Transform Data)
// ==========================================

function mapCategory(category) {
    const brand = CAR_BRANDS.find(b => b.id === category.id);
    return {
        id: category.id,
        name: brand ? brand.name : `Class ${category.id}`
    };
}

function mapProductToCar(product) {
    const modelIndex = product.id % CAR_MODELS.length;
    const imageIndex = product.id % CAR_IMAGES.length;

    let engineType = product.vegeterian ? "Electric Dual-Motor" : "V8 Twin-Turbo";
    let hp = 300 + (product.spiciness * 150);

    return {
        id: product.id,
        model: CAR_MODELS[modelIndex],
        price: product.price * 1000,
        image: CAR_IMAGES[imageIndex],
        specs: {
            engine: engineType,
            horsepower: `${hp} HP`,
            zeroToSixty: `${(4.5 - (product.spiciness * 0.5)).toFixed(1)}s`
        }
    };
}

// ==========================================
// UI LOGIC (Render)
// ==========================================

function renderCategories(categories, onSelect) {
    const container = document.getElementById('category-filters');
    if (!container) return;

    container.innerHTML = '';

    const allBtn = document.createElement('div');
    allBtn.className = 'category-btn active';
    allBtn.textContent = 'All Categories';
    allBtn.onclick = () => {
        document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        allBtn.classList.add('active');
        onSelect(null);
    };
    container.appendChild(allBtn);

    categories.forEach(cat => {
        const mapped = mapCategory(cat);
        const btn = document.createElement('div');
        btn.className = 'category-btn';
        btn.textContent = mapped.name;
        btn.onclick = () => {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            onSelect(mapped.id);
        };
        container.appendChild(btn);
    });
}

function renderCars(products) {
    const grid = document.getElementById('car-grid');
    if (!grid) return;

    grid.innerHTML = '';

    if (!products || products.length === 0) {
        grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: #94a3b8;">No cars found with these specs.</div>';
        return;
    }

    products.forEach(product => {
        const car = mapProductToCar(product);

        const card = document.createElement('div');
        card.className = 'car-card';
        card.innerHTML = `
            <img src="${car.image}" alt="${car.model}" class="car-image">
            <div class="car-info">
                <div class="car-brand">LuxeDrive Certified</div>
                <div class="car-model">${car.model}</div>
                <div class="car-specs">
                    <span>${car.specs.horsepower}</span>
                    <span>${car.specs.zeroToSixty}</span>
                    <span class="price-tag">$${car.price.toLocaleString()}</span>
                </div>
            </div>
        `;
        grid.appendChild(card);
    });
}

// ==========================================
// APP CONTROLLER (Main)
// ==========================================

let currentFilters = {
    categoryId: null,
    vegeterian: undefined,
    spiciness: undefined
};

async function init() {
    console.log("Initializing LuxeDrive...");

    // Load Categories
    const categories = await getCategories();
    renderCategories(categories, handleCategorySelect);

    // Load Initial Cars
    await loadCars();

    // Setup Side Filters
    setupEventListeners();
}

function setupEventListeners() {
    const ecoFilter = document.getElementById('filter-eco');
    if (ecoFilter) {
        ecoFilter.addEventListener('change', (e) => {
            if (e.target.checked) {
                currentFilters.vegeterian = true;
            } else {
                delete currentFilters.vegeterian;
            }
            loadCars();
        });
    }

    const sportFilter = document.getElementById('filter-sport');
    if (sportFilter) {
        sportFilter.addEventListener('change', (e) => {
            if (e.target.checked) {
                currentFilters.spiciness = 2; // Mock logic: Sport = Level 2 Spice
            } else {
                delete currentFilters.spiciness;
            }
            loadCars();
        });
    }
}

function handleCategorySelect(id) {
    if (id) {
        currentFilters.categoryId = id;
    } else {
        delete currentFilters.categoryId;
    }
    loadCars();
}

async function loadCars() {
    const grid = document.getElementById('car-grid');
    if (grid) grid.innerHTML = '<div class="loading-state">Updating Showroom...</div>';

    let cars = [];
    try {
        const hasFilters = Object.keys(currentFilters).some(k => currentFilters[k] !== undefined && currentFilters[k] !== null);

        if (hasFilters) {
            cars = await getFilteredProducts(currentFilters);
        } else {
            cars = await getProducts();
        }
    } catch (e) {
        console.error("Error loading cars:", e);
        if (grid) grid.innerHTML = '<div class="loading-state" style="color:red">Connection Failed. Check Console.</div>';
    }

    renderCars(cars);
}

// Start App when DOM is ready
document.addEventListener('DOMContentLoaded', init);
