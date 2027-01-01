
// ======================================
// LUNMART - LOAD PRODUCTS FROM APPWRITE
// ======================================

let allProducts = [];
let productRealtimeSubscription = null;

const FALLBACK_IMAGE = "assets/img/no-product.jpg";


// ======================================
// HTML ESCAPING
// ======================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// ======================================
// LOAD PRODUCTS
// ======================================

async function loadProducts() {

    const inventoryContainer =
        document.getElementById("inventoryContainer");

    if (!inventoryContainer) {
        console.error("Product inventory container not found.");
        return;
    }

    inventoryContainer.innerHTML = `
        <div class="col-12 text-center">
            <p>Loading products...</p>
        </div>
    `;

    try {

        const response = await tablesDB.listRows({
            databaseId: DATABASE_ID,
            tableId: PRODUCTS_TABLE_ID,
            queries: [
                Appwrite.Query.equal("status", ["active"]),
                Appwrite.Query.limit(100)
            ]
        });

        allProducts = response.rows || [];

        console.log("Lunmart products:", allProducts);

        setupProductFilters();

        applyProductFilters();

    } catch (error) {

        console.error("Error loading products:", error);

        inventoryContainer.innerHTML = `
            <div class="col-12 text-center">
                <h3>Unable to load products.</h3>
                <p>Please try again later.</p>
            </div>
        `;
    }
}


// ======================================
// SET UP FILTERS
// ======================================

function setupProductFilters() {

    const brandFilter =
        document.getElementById("brandFilter");

    const categoryFilter =
        document.getElementById("categoryFilter");

    const params = new URLSearchParams(
        window.location.search
    );

    const urlBrand = params.get("brand");
    const urlCategory = params.get("category");
    const urlBudget = params.get("budget");


    // Populate brands

    if (brandFilter) {

        const brands = [
            ...new Set(
                allProducts
                    .map(product => product.brand)
                    .filter(Boolean)
            )
        ].sort();

        brandFilter.innerHTML =
            '<option value="">All Brands</option>';

        brands.forEach(brand => {

            brandFilter.innerHTML += `
                <option value="${escapeHTML(brand)}">
                    ${escapeHTML(brand)}
                </option>
            `;

        });

        brandFilter.value = urlBrand || "";
    }


    // Populate categories

    if (categoryFilter) {

        const categories = [
            ...new Set(
                allProducts
                    .map(product => product.category)
                    .filter(Boolean)
            )
        ].sort();

        categoryFilter.innerHTML =
            '<option value="">All Categories</option>';

        categories.forEach(category => {

            categoryFilter.innerHTML += `
                <option value="${escapeHTML(category)}">
                    ${escapeHTML(category)}
                </option>
            `;

        });

        categoryFilter.value = urlCategory || "";
    }


    // Budget

    const budgetFilter =
        document.getElementById("budgetFilter");

    if (budgetFilter) {
        budgetFilter.value = urlBudget || "";
    }


    // Update Nice Select if available

    if (window.jQuery && jQuery.fn.niceSelect) {

        if (brandFilter) {
            jQuery(brandFilter).niceSelect("update");
        }

        if (categoryFilter) {
            jQuery(categoryFilter).niceSelect("update");
        }

        if (budgetFilter) {
            jQuery(budgetFilter).niceSelect("update");
        }
    }
}


// ======================================
// APPLY PRODUCT FILTERS
// ======================================

function applyProductFilters() {

    const inventoryContainer =
        document.getElementById("inventoryContainer");

    if (!inventoryContainer) return;

    const brand =
        document.getElementById("brandFilter")?.value || "";

    const category =
        document.getElementById("categoryFilter")?.value || "";

    const budget =
        document.getElementById("budgetFilter")?.value || "";


    let products = [...allProducts];


    // Brand filter

    if (brand) {

        products = products.filter(product =>
            product.brand?.toLowerCase() === brand.toLowerCase()
        );

    }


    // Category filter

    if (category) {

        products = products.filter(product =>
            product.category?.toLowerCase() === category.toLowerCase()
        );

    }


    // Budget filter

    if (budget) {

        const [minPrice, maxPrice] =
            budget.split("-").map(Number);

        if (
            Number.isFinite(minPrice) &&
            Number.isFinite(maxPrice)
        ) {

            products = products.filter(product => {

                const price = Number(product.price);

                return price >= minPrice &&
                       price <= maxPrice;

            });

        }
    }


    // Search filter

    const searchInput =
        document.getElementById("productSearch");

    const searchTerm =
        searchInput?.value.trim().toLowerCase() || "";

    if (searchTerm) {

        products = products.filter(product => {

            return [
                product.name,
                product.brand,
                product.category,
                product.sku,
                product.description
            ].some(value =>
                String(value || "")
                    .toLowerCase()
                    .includes(searchTerm)
            );

        });

    }


    renderProducts(products);
}


// ======================================
// RENDER PRODUCTS
// ======================================

function renderProducts(products) {

    const inventoryContainer =
        document.getElementById("inventoryContainer");

    if (!inventoryContainer) return;

    inventoryContainer.innerHTML = "";


    if (!products.length) {

        inventoryContainer.innerHTML = `
            <div class="col-12 text-center">
                <h3>No products found.</h3>
                <p>Try changing your search or filters.</p>
            </div>
        `;

        return;
    }


    products.forEach(product => {

        inventoryContainer.insertAdjacentHTML(
            "beforeend",
            createProductCard(product)
        );

    });

}


// ======================================
// CREATE PRODUCT CARD
// ======================================

function createProductCard(product) {

    let imageUrl = FALLBACK_IMAGE;

    if (product.coverImageId) {

        try {

            imageUrl = storage
                .getFileView(
                    BUCKET_ID,
                    product.coverImageId
                )
                .toString();

        } catch (error) {

            console.error("Product image error:", error);

        }
    }


    const productName = escapeHTML(product.name);
    const brand = escapeHTML(product.brand || "");
    const category = escapeHTML(product.category || "");
    const productId = encodeURIComponent(product.$id);

    const price = Number(product.price || 0);

    const compareAtPrice =
        Number(product.compareAtPrice || 0);


    return `

        <div class="col-xl-3 col-lg-4 col-md-6">

            <div class="product-card">

                <div class="product-img">

                    <img
                        src="${imageUrl}"
                        alt="${productName}"
                        loading="lazy"
                        onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}'"
                        style="
                            width:100%;
                            height:220px;
                            object-fit:cover;
                        "
                    >

                </div>


                <div class="product-content">

                    <small>${brand}</small>

                    <h5>

                        <a href="product-details.html?id=${productId}">
                            ${productName}
                        </a>

                    </h5>

                    <div class="price-location">

                        <div class="price">

                            <strong>
                                ₦${price.toLocaleString("en-NG")}
                            </strong>

                            ${
                                compareAtPrice > price
                                ? `
                                    <del>
                                        ₦${compareAtPrice.toLocaleString("en-NG")}
                                    </del>
                                `
                                : ""
                            }

                        </div>

                        <div class="location">
                            ${category}
                        </div>

                    </div>


                    <div class="content-btm">

                        <a
                            class="view-btn2"
                            href="product-details.html?id=${productId}"
                        >
                            View Product
                        </a>

                    </div>

                </div>

            </div>

        </div>

    `;

}


// ======================================
// FILTER EVENTS
// ======================================

document.addEventListener("DOMContentLoaded", async () => {

    const brandFilter =
        document.getElementById("brandFilter");

    const categoryFilter =
        document.getElementById("categoryFilter");

    const budgetFilter =
        document.getElementById("budgetFilter");

    const searchInput =
        document.getElementById("productSearch");


    brandFilter?.addEventListener(
        "change",
        applyProductFilters
    );

    categoryFilter?.addEventListener(
        "change",
        applyProductFilters
    );

    budgetFilter?.addEventListener(
        "change",
        applyProductFilters
    );

    searchInput?.addEventListener(
        "input",
        applyProductFilters
    );


    // Search form

    const searchForm =
        document.querySelector(".product-search-area form");

    searchForm?.addEventListener("submit", event => {

        event.preventDefault();

        const params = new URLSearchParams();

        if (brandFilter?.value) {
            params.set("brand", brandFilter.value);
        }

        if (categoryFilter?.value) {
            params.set("category", categoryFilter.value);
        }

        if (budgetFilter?.value) {
            params.set("budget", budgetFilter.value);
        }

        const query = params.toString();

        window.location.href = query
            ? `inventory.html?${query}`
            : "inventory.html";

    });


    // Load products

    await loadProducts();


    // ======================================
    // APPWRITE REALTIME
    // ======================================

    try {

        const realtime = new Appwrite.Realtime(client);

        productRealtimeSubscription = realtime.subscribe(
            `tablesdb.${DATABASE_ID}.tables.${PRODUCTS_TABLE_ID}.rows`,
            response => {

                console.log(
                    "Lunmart product update:",
                    response.events,
                    response.payload
                );

                loadProducts();

            }
        );

        console.log(
            "✅ Lunmart live product updates enabled"
        );

    } catch (error) {

        console.error(
            "Realtime connection failed:",
            error
        );

    }

});
