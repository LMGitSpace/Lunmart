// ======================================
// Load Cars From Appwrite
// ======================================

async function loadCars() {
    try {
       const response = await databases.listDocuments(
    DATABASE_ID,
    CARS_COLLECTION_ID,
    [
        Appwrite.Query.equal("status", "Available")
    ]
);

        console.log("Cars:", response.documents);

        const inventoryContainer = document.getElementById("inventoryContainer");

        if (!inventoryContainer) {
            console.error("inventoryContainer not found.");
            return;
        }

        const params = new URLSearchParams(window.location.search);

const urlCategory = params.get("category") || "";
const urlBrand = params.get("brand") || "";
const urlBudget = params.get("budget") || "";

const categoryFilter = document.getElementById("categoryFilter");
const brandFilter = document.getElementById("brandFilter");
const budgetFilter = document.getElementById("budgetFilter");

// Populate Category dropdown
if (categoryFilter) {
    const categories = [...new Set(
        response.documents
            .map(product => String(product.category || "").trim())
            .filter(Boolean)
    )].sort();

    categoryFilter.innerHTML = '<option value="">All Categories</option>';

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

// Populate Brand dropdown based on selected Category
function updateBrandDropdown(selectedCategory = "", preferredBrand = "") {
    if (!brandFilter) return;

    if (!selectedCategory) {
        brandFilter.innerHTML =
            '<option value="">Select a Category First</option>';

        brandFilter.value = "";
        brandFilter.disabled = true;

        $(brandFilter).niceSelect("update");
        return;
    }

    const brands = [...new Set(
        response.documents
            .filter(product =>
                String(product.category || "").trim().toLowerCase() ===
                selectedCategory.trim().toLowerCase()
            )
            .map(product => String(product.brand || "").trim())
            .filter(Boolean)
    )].sort();

    brandFilter.innerHTML = '<option value="">All Brands</option>';

    brands.forEach(brand => {
        const option = document.createElement("option");
        option.value = brand;
        option.textContent = brand;
        brandFilter.appendChild(option);
    });

    brandFilter.disabled = brands.length === 0;

    const matchingBrand = brands.find(brand =>
        brand.toLowerCase() === preferredBrand.toLowerCase()
    );

    brandFilter.value = matchingBrand || "";

    $(brandFilter).niceSelect("update");
}

updateBrandDropdown(categoryFilter?.value || "", urlBrand);

// Update brands whenever category changes
$(document)
    .off("change.inventory", "#categoryFilter")
    .on("change.inventory", "#categoryFilter", function() {
        updateBrandDropdown(this.value);

        // Reset the previous brand when category changes
        $(brandFilter).val("").niceSelect("update");
    });

if (categoryFilter) {
    $(categoryFilter).niceSelect("update");
}

// Set Budget dropdown
if (budgetFilter) {
    budgetFilter.value = urlBudget;
    $(budgetFilter).niceSelect("update");
}

        // Start with all cars
        let cars = response.documents;

      // Filter by Category
if (urlCategory) {
    cars = cars.filter(product =>
        String(product.category || "").trim().toLowerCase() ===
        urlCategory.trim().toLowerCase()
    );
}

// Filter by Brand
if (urlBrand) {
    cars = cars.filter(product =>
        String(product.brand || "").trim().toLowerCase() ===
        urlBrand.trim().toLowerCase()
    );
}

// Filter by Budget
if (urlBudget) {
    const [minPrice, maxPrice] = urlBudget.split("-").map(Number);

    if (!isNaN(minPrice) && !isNaN(maxPrice)) {
        cars = cars.filter(product => {
            const price = Number(product.price);

            return price >= minPrice && price <= maxPrice;
        });
    }
}

        inventoryContainer.innerHTML = "";

        if (cars.length === 0) {
            inventoryContainer.innerHTML = `
                <div class="col-12 text-center">
                    <h3>No vehicles found.</h3>
                    <p>No vehicles match your selected filters.</p>
                </div>
            `;
            return;
        }

        cars.forEach(car => {
            inventoryContainer.innerHTML += createCarCard(car);
        });

    } catch (error) {
        console.error("Error loading cars:", error);
    }
}


document.querySelector(".product-search-area form")
    .addEventListener("submit", function(event) {
        event.preventDefault();

        const category = document.getElementById("categoryFilter").value;
        const brand = document.getElementById("brandFilter").value;
        const budget = document.getElementById("budgetFilter").value;

        const params = new URLSearchParams();

        if (category) params.set("category", category);
        if (brand) params.set("brand", brand);
        if (budget) params.set("budget", budget);

        const newUrl = params.toString()
            ? `inventory.html?${params.toString()}`
            : "inventory.html";

        window.location.replace(newUrl);
    });


// ======================================
// Create Car Card
// ======================================

function createCarCard(car) {
    
let imageUrl = "";

if (car.coverImageId) {

    imageUrl = storage
        .getFileView(BUCKET_ID, car.coverImageId)
        .toString();

    console.log("COVER IMAGE DEBUG:", {
        product: car.name,
        fileId: car.coverImageId,
        bucketId: BUCKET_ID,
        imageUrl: imageUrl
    });

} else {

    console.warn(
        "Product has no coverImageId:",
        car.name,
        car.$id
    );
}

    return `

<div class="col-xl-3 col-lg-4 col-md-6">

    <div class="product-card">

        <div class="product-img">

            <img
    src="${imageUrl}"
    alt="${car.name || "Product"}"
    style="width:100%;height:220px;object-fit:cover;"
    onerror="this.onerror=null;this.src='assets/img/no-car.jpg';"
>

        </div>

        <div class="product-content">

            <h5>

               <a href="car-details.html?id=${car.$id}">
                  ${car.name}
               </a>

            </h5>

            <div class="price-location">

                <div class="price">

                    <strong>
                        ₦${Number(car.price).toLocaleString()}
                    </strong>

                </div>

                <div class="location">

                    <i class="bi bi-geo-alt"></i>

                    ${car.category || ""}

                </div>

            </div>

            <div class="content-btm">

                <a
                    class="view-btn2"
                    href="car-details.html?id=${car.$id}">

                    View Details

                </a>

            </div>

        </div>

    </div>

</div>

`;

}



// ======================================
// Load Page + Appwrite Realtime
// ======================================
document.addEventListener("DOMContentLoaded", async () => {
    await loadCars();

    try {
        const realtime = new Appwrite.Realtime(client);

        const subscription = await realtime.subscribe(
            `tablesdb.${DATABASE_ID}.tables.${CARS_COLLECTION_ID}.rows`,
            (response) => {
                console.log(
                    "🔄 Inventory update received:",
                    response.events,
                    response.payload
                );

                // Reload inventory so Reserved cars disappear.
                loadCars();
            }
        );

        console.log("✅ Live inventory updates enabled");

        window.carInventoryRealtimeSubscription = subscription;

    } catch (error) {
        console.error(
            "❌ Failed to enable live inventory updates:",
            error
        );
    }
});
