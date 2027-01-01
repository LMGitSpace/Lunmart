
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
// NICE SELECT UPDATE
// ======================================

function updateNiceSelect(selectElement) {

    if (window.jQuery && jQuery.fn.niceSelect && selectElement) {
        jQuery(selectElement).niceSelect("update");
    }

}


// ======================================
// POPULATE BRAND FILTER
// ======================================

function populateBrandFilter(selectedCategory, preferredBrand = "") {

    const brandFilter =
        document.getElementById("brandFilter");

    if (!brandFilter) return;

    // No category selected: disable brand dropdown.

    if (!selectedCategory) {

        brandFilter.innerHTML =
            '<option value="">Select a Category First</option>';

        brandFilter.value = "";
        brandFilter.disabled = true;

        updateNiceSelect(brandFilter);

        return;
    }


    // Get brands that have products in the selected category.

    const brands = [...new Set(

        allProducts

            .filter(product =>
                String(product.category || "").toLowerCase() ===
                String(selectedCategory).toLowerCase()
            )

            .map(product =>
                String(product.brand || "").trim()
            )

            .filter(Boolean)

    )].sort((a, b) => a.localeCompare(b));


    brandFilter.innerHTML =
        '<option value="">All Brands</option>';


    brands.forEach(brand => {

        const option = document.createElement("option");

        option.value = brand;
        option.textContent = brand;

        brandFilter.appendChild(option);

    });


    brandFilter.disabled = brands.length === 0;


    // Restore brand from URL if it belongs to this category.

    const matchingBrand = brands.find(brand =>
        brand.toLowerCase() ===
        String(preferredBrand).toLowerCase()
    );

    brandFilter.value = matchingBrand || "";

    updateNiceSelect(brandFilter);

}


// ======================================
// SET UP FILTERS
// ======================================

function setupProductFilters() {

    const brandFilter =
        document.getElementById("brandFilter");

    const categoryFilter =
        document.getElementById("categoryFilter");

    const budgetFilter =
        document.getElementById("budgetFilter");


    const params = new URLSearchParams(
        window.location.search
    );

    const urlBrand = params.get("brand") || "";
    const urlCategory = params.get("category") || "";
    const urlBudget = params.get("budget") || "";


    // ======================================
    // POPULATE CATEGORIES
    // ======================================

    if (categoryFilter) {

        const categories = [...new Set(

            allProducts

                .map(product =>
                    String(product.category || "").trim()
                )

                .filter(Boolean)

        )].sort((a, b) => a.localeCompare(b));


        categoryFilter.innerHTML =
            '<option value="">All Categories</option>';


        categories.forEach(category => {

            const option = document.createElement("option");

            option.value = category;
            option.textContent = category;

            categoryFilter.appendChild(option);

        });


        const matchingCategory = categories.find(category =>
            category.toLowerCase() === urlCategory.toLowerCase()
        );

        categoryFilter.value = matchingCategory || "";

    }


    // ======================================
    // POPULATE BRANDS
    // ======================================

    populateBrandFilter(
        categoryFilter?.value || "",
        urlBrand
    );


    // ======================================
    // BUDGET
    // ======================================

    if (budgetFilter) {
        budgetFilter.value = urlBudget;
    }


    updateNiceSelect(categoryFilter);
    updateNiceSelect(brandFilter);
    updateNiceSelect(budgetFilter);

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


    // ======================================
    // CATEGORY FILTER
    // ======================================

    if (category) {

        products = products.filter(product =>
            String(product.category || "").toLowerCase() ===
            category.toLowerCase()
        );

    }


    // ======================================
    // BRAND FILTER
    // ======================================

    if (brand) {

        products = products.filter(product =>
            String(product.brand || "").toLowerCase() ===
            brand.toLowerCase()
        );

    }


    // ======================================
    // BUDGET FILTER
    // ======================================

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


    // ======================================
    // SEARCH FILTER
    // ======================================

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


    // ======================================
    // BRAND CHANGE
    // ======================================

    brandFilter?.addEventListener(
        "change",
        applyProductFilters
    );


    // ======================================
    // CATEGORY CHANGE
    // ======================================

    categoryFilter?.addEventListener("change", () => {

        // Reset brand when category changes.

        populateBrandFilter(categoryFilter.value);

        applyProductFilters();

    });


    // ======================================
    // BUDGET CHANGE
    // ======================================

    budgetFilter?.addEventListener(
        "change",
        applyProductFilters
    );


    // ======================================
    // SEARCH CHANGE
    // ======================================

    searchInput?.addEventListener(
        "input",
        applyProductFilters
    );


    // ======================================
    // SEARCH FORM SUBMISSION
    // ======================================

    const searchForm =
        document.querySelector(".product-search-area form");


    searchForm?.addEventListener("submit", event => {

        event.preventDefault();


        const params = new URLSearchParams();


        if (categoryFilter?.value) {
            params.set("category", categoryFilter.value);
        }


        if (brandFilter?.value && !brandFilter.disabled) {
            params.set("brand", brandFilter.value);
        }


        if (budgetFilter?.value) {
            params.set("budget", budgetFilter.value);
        }


        const searchTerm = searchInput?.value.trim();

        if (searchTerm) {
            params.set("search", searchTerm);
        }


        const query = params.toString();


        window.location.href = query
            ? `inventory.html?${query}`
            : "inventory.html";

    });


    // ======================================
    // RESTORE SEARCH FROM URL
    // ======================================

    const initialSearch =
        new URLSearchParams(window.location.search).get("search");


    if (searchInput && initialSearch) {
        searchInput.value = initialSearch;
    }


    // ======================================
    // LOAD PRODUCTS
    // ======================================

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
