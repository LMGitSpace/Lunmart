
// ========================================
// LUNMART ADMIN PRODUCT MANAGEMENT
// Existing file: admin-add-car.js
// ========================================

let editingCarId = null;

const account = new Appwrite.Account(client);
const teams = new Appwrite.Teams(client);

const ADMIN_TEAM_ID = "6a9fd895001ca97364d4";

// ========================================
// HTML ELEMENTS
// ========================================

const adminLogin = document.getElementById("adminLogin");
const adminPanel = document.getElementById("adminPanel");

const emailStep = document.getElementById("emailStep");
const otpStep = document.getElementById("otpStep");

const adminEmail = document.getElementById("adminEmail");
const adminOtp = document.getElementById("adminOtp");

const sendOtpBtn = document.getElementById("sendOtpBtn");
const verifyOtpBtn = document.getElementById("verifyOtpBtn");
const backToEmailBtn = document.getElementById("backToEmailBtn");
const logoutBtn = document.getElementById("logoutBtn");

const loginMessage = document.getElementById("loginMessage");

const carForm = document.getElementById("carForm");
const vehicleTableBody = document.getElementById("vehicleTableBody");
const vehicleSearch = document.getElementById("vehicleSearch");
const vehicleStatusFilter = document.getElementById("vehicleStatusFilter");

const formTitle = document.getElementById("formTitle");
const submitButton = carForm.querySelector('button[type="submit"]');
const cancelEditBtn = document.getElementById("cancelEditBtn");

let loginUserId = "";
let allVehicles = [];

// ========================================
// HELPER FUNCTIONS
// ========================================

function showMessage(message, error = false) {
    loginMessage.textContent = message;
    loginMessage.style.color = error ? "#dc3545" : "#198754";
}

function getField(id) {
    return document.getElementById(id);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function generateSlug(name) {
    return name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function formatPrice(price) {
    return "₦" + Number(price || 0).toLocaleString("en-NG");
}

function resetProductForm() {
    editingCarId = null;

    carForm.reset();

    getField("status").value = "Active";
    getField("stockQuantity").value = "0";

    formTitle.textContent = "Add Product";
    submitButton.textContent = "Save Product";

    cancelEditBtn.style.display = "none";
    getField("coverImage").required = true;
}

// ========================================
// ADMIN AUTHENTICATION
// ========================================

async function checkAdminAccess() {
    try {
        const user = await account.get();

        const result = await teams.list();

        const isAdmin = result.teams.some(
            team => team.$id === ADMIN_TEAM_ID
        );

        if (!isAdmin) {
            await account.deleteSession("current");

            adminLogin.style.display = "block";
            adminPanel.style.display = "none";

            showMessage(
                "Access denied. You are not a Lunmart administrator.",
                true
            );

            return false;
        }

        adminLogin.style.display = "none";
        adminPanel.style.display = "block";

        console.log("Admin authenticated:", user.email);

        return true;

    } catch (error) {
        console.error("Admin authentication failed:", error);

        adminLogin.style.display = "block";
        adminPanel.style.display = "none";

        return false;
    }
}

// ========================================
// SEND OTP
// ========================================

sendOtpBtn.addEventListener("click", async () => {
    const email = adminEmail.value.trim();

    if (!email) {
        showMessage("Please enter your email address.", true);
        return;
    }

    sendOtpBtn.disabled = true;
    showMessage("Sending OTP...");

    try {
        const token = await account.createEmailToken(
            Appwrite.ID.unique(),
            email
        );

        loginUserId = token.userId;

        emailStep.style.display = "none";
        otpStep.style.display = "block";

        showMessage("OTP sent. Check your email.");

    } catch (error) {
        console.error(error);

        showMessage(
            error.message || "Unable to send OTP.",
            true
        );

    } finally {
        sendOtpBtn.disabled = false;
    }
});

// ========================================
// VERIFY OTP
// ========================================

verifyOtpBtn.addEventListener("click", async () => {
    const otp = adminOtp.value.trim();

    if (!otp || otp.length !== 6) {
        showMessage("Enter the 6-digit OTP.", true);
        return;
    }

    if (!loginUserId) {
        showMessage("Please request a new OTP.", true);
        return;
    }

    verifyOtpBtn.disabled = true;
    showMessage("Verifying OTP...");

    try {
        await account.createSession(loginUserId, otp);

        const allowed = await checkAdminAccess();

        if (!allowed) return;

        await loadVehicles();

        showMessage("Login successful.");

    } catch (error) {
        console.error(error);

        showMessage(
            error.message || "Invalid OTP.",
            true
        );

    } finally {
        verifyOtpBtn.disabled = false;
    }
});

// ========================================
// CHANGE EMAIL
// ========================================

backToEmailBtn.addEventListener("click", () => {
    otpStep.style.display = "none";
    emailStep.style.display = "block";

    adminOtp.value = "";
    loginUserId = "";

    showMessage("");
});

// ========================================
// LOGOUT
// ========================================

logoutBtn.addEventListener("click", async () => {
    try {
        await account.deleteSession("current");
    } catch (error) {
        console.error(error);
    }

    adminPanel.style.display = "none";
    adminLogin.style.display = "block";

    emailStep.style.display = "block";
    otpStep.style.display = "none";

    adminEmail.value = "";
    adminOtp.value = "";

    loginUserId = "";

    resetProductForm();

    showMessage("You have been logged out.");
});

// ========================================
// IMAGE UPLOAD
// ========================================

async function uploadImage(file) {
    const uploadedFile = await storage.createFile(
        BUCKET_ID,
        Appwrite.ID.unique(),
        file
    );

    return uploadedFile.$id;
}

// ========================================
// CREATE / UPDATE PRODUCT
// ========================================

carForm.addEventListener("submit", async event => {
    event.preventDefault();

    submitButton.disabled = true;
    submitButton.textContent = editingCarId
        ? "Updating..."
        : "Saving...";

    try {
        const isAdmin = await checkAdminAccess();

        if (!isAdmin) {
            throw new Error("Access denied.");
        }

        // PRODUCT INFORMATION

        const name = getField("productName").value.trim();
        const sku = getField("sku").value.trim();
        const category = getField("category").value.trim();
        const subcategory = getField("subcategory").value.trim();
        const brand = getField("brand").value.trim();
        const color = getField("color").value.trim();

        const price = Number(getField("price").value);

        const compareAtPriceValue =
            getField("compareAtPrice").value;

        const stockQuantity = Number(
            getField("stockQuantity").value || 0
        );

        const status = getField("status").value;

        const description =
            getField("description").value.trim();

        const featured = getField("featured").checked;

        const coverFile =
            getField("coverImage").files[0];

        const galleryFiles = Array.from(
            getField("galleryImages").files
        );

        // VALIDATION

        if (!name || !category) {
            throw new Error(
                "Product name and category are required."
            );
        }

        if (!Number.isFinite(price) || price < 0) {
            throw new Error("Enter a valid selling price.");
        }

        if (
            compareAtPriceValue !== "" &&
            (
                !Number.isFinite(Number(compareAtPriceValue)) ||
                Number(compareAtPriceValue) < 0
            )
        ) {
            throw new Error("Enter a valid previous price.");
        }

        if (
            !Number.isInteger(stockQuantity) ||
            stockQuantity < 0
        ) {
            throw new Error(
                "Stock quantity must be a whole number."
            );
        }

        if (!["Active", "Draft"].includes(status)) {
            throw new Error("Invalid product status.");
        }

        if (galleryFiles.length > 7) {
            throw new Error(
                "Maximum 7 gallery images allowed."
            );
        }

        if (!editingCarId && !coverFile) {
            throw new Error("Please select a cover image.");
        }

        // FIND EXISTING PRODUCT WHEN EDITING

        const existingProduct = editingCarId
            ? allVehicles.find(
                product => product.$id === editingCarId
            )
            : null;

        if (editingCarId && !existingProduct) {
            throw new Error(
                "Product being edited was not found."
            );
        }

        // PRESERVE EXISTING IMAGES

        let coverImageId =
            existingProduct?.coverImageId || null;

        let galleryImageIds = Array.isArray(
            existingProduct?.galleryImageIds
        )
            ? [...existingProduct.galleryImageIds]
            : [];

        // UPLOAD NEW COVER IMAGE

        if (coverFile) {
            coverImageId = await uploadImage(coverFile);
        }

        // UPLOAD NEW GALLERY IMAGES

        if (galleryFiles.length > 0) {
            galleryImageIds = [];

            for (const file of galleryFiles) {
                const fileId = await uploadImage(file);

                galleryImageIds.push(fileId);
            }
        }

        if (!coverImageId) {
            throw new Error("A cover image is required.");
        }

        // PRODUCT DATA MATCHING YOUR EXISTING TABLE COLUMNS

        const productData = {
            name: name,
            slug: generateSlug(name),
            sku: sku,
            category: category,
            subcategory: subcategory,
            brand: brand,
            description: description,
            price: price,
            compareAtPrice: compareAtPriceValue === ""
                ? 0
                : Number(compareAtPriceValue),
            stockQuantity: stockQuantity,
            status: status,
            featured: featured,
            coverImageId: coverImageId,
            galleryImageIds: galleryImageIds,
            color: color
        };

        // UPDATE EXISTING PRODUCT

        if (editingCarId) {
            await tablesDB.updateRow({
                databaseId: DATABASE_ID,
                tableId: PRODUCTS_TABLE_ID,
                rowId: editingCarId,
                data: productData
            });

            alert("Product updated successfully!");

        } else {

            // CREATE NEW PRODUCT

            await tablesDB.createRow({
                databaseId: DATABASE_ID,
                tableId: PRODUCTS_TABLE_ID,
                rowId: Appwrite.ID.unique(),
                data: productData
            });

            alert("Product added successfully!");
        }

        resetProductForm();

        await loadVehicles();

    } catch (error) {
        console.error("Product save failed:", error);

        alert(
            error.message || "Something went wrong."
        );

    } finally {
        submitButton.disabled = false;

        submitButton.textContent = editingCarId
            ? "Update Product"
            : "Save Product";
    }
});

// ========================================
// LOAD PRODUCTS
// ========================================

async function loadVehicles() {
    if (!vehicleTableBody) return;

    vehicleTableBody.innerHTML = `
        <tr>
            <td colspan="8" class="table-message">
                Loading products...
            </td>
        </tr>
    `;

    try {
        const result = await tablesDB.listRows({
            databaseId: DATABASE_ID,
            tableId: PRODUCTS_TABLE_ID,
            queries: [
                Appwrite.Query.limit(100)
            ]
        });

        allVehicles = result.rows || [];

        renderVehicleTable();

    } catch (error) {
        console.error("Failed to load products:", error);

        vehicleTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="table-message">
                    Unable to load products. Check the console.
                </td>
            </tr>
        `;
    }
}

// ========================================
// RENDER PRODUCT TABLE
// ========================================

function renderVehicleTable() {
    const searchTerm = vehicleSearch.value
        .trim()
        .toLowerCase();

    const selectedStatus = vehicleStatusFilter.value;

    const filteredProducts = allVehicles.filter(product => {
        const searchableText = [
            product.name,
            product.category,
            product.subcategory,
            product.brand,
            product.sku
        ].join(" ").toLowerCase();

        const matchesSearch =
            !searchTerm ||
            searchableText.includes(searchTerm);

        const matchesStatus =
            selectedStatus === "all" ||
            product.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    if (!filteredProducts.length) {
        vehicleTableBody.innerHTML = `
            <tr>
                <td colspan="8" class="table-message">
                    No products found.
                </td>
            </tr>
        `;

        return;
    }

    vehicleTableBody.innerHTML = filteredProducts.map(product => {

        const statusClass =
            product.status === "Active"
                ? "status-active"
                : product.status === "Draft"
                    ? "status-draft"
                    : "status-other";

        return `
            <tr>

                <td class="vehicle-name">
                    ${escapeHTML(product.name)}
                </td>

                <td>
                    ${escapeHTML(product.category || "—")}
                </td>

                <td>
                    ${escapeHTML(product.brand || "—")}
                </td>

                <td>
                    ${formatPrice(product.price)}
                </td>

                <td>
                    ${Number(product.stockQuantity || 0).toLocaleString()}
                </td>

                <td>
                    <span class="status-badge ${statusClass}">
                        ${escapeHTML(product.status || "Unknown")}
                    </span>
                </td>

                <td>
                    ${product.featured ? "Yes" : "No"}
                </td>

                <td>
                    <button
                        type="button"
                        class="action-btn edit-vehicle-btn"
                        data-car-id="${escapeHTML(product.$id)}"
                    >
                        Edit
                    </button>

                    <button
                        type="button"
                        class="action-btn delete-btn delete-vehicle-btn"
                        data-car-id="${escapeHTML(product.$id)}"
                    >
                        Delete
                    </button>
                </td>

            </tr>
        `;
    }).join("");
}

// ========================================
// SEARCH AND STATUS FILTER
// ========================================

vehicleSearch.addEventListener(
    "input",
    renderVehicleTable
);

vehicleStatusFilter.addEventListener(
    "change",
    renderVehicleTable
);

// ========================================
// EDIT PRODUCT
// ========================================

function editVehicle(productId) {
    const product = allVehicles.find(
        item => item.$id === productId
    );

    if (!product) {
        alert("Product not found.");
        return;
    }

    getField("productName").value = product.name || "";
    getField("sku").value = product.sku || "";

    getField("category").value = product.category || "";
    getField("subcategory").value = product.subcategory || "";

    getField("brand").value = product.brand || "";
    getField("color").value = product.color || "";

    getField("price").value = product.price ?? "";

    getField("compareAtPrice").value =
        product.compareAtPrice ?? "";

    getField("stockQuantity").value =
        product.stockQuantity ?? 0;

    getField("status").value =
        product.status || "Active";

    getField("description").value =
        product.description || "";

    getField("featured").checked =
        Boolean(product.featured);

    // A new cover image is optional during editing.
    getField("coverImage").required = false;

    editingCarId = productId;

    formTitle.textContent = "Edit Product";
    submitButton.textContent = "Update Product";

    cancelEditBtn.style.display = "block";

    carForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ========================================
// DELETE PRODUCT
// ========================================

async function deleteVehicle(productId) {
    const product = allVehicles.find(
        item => item.$id === productId
    );

    if (!product) {
        alert("Product not found.");
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to permanently delete "${product.name}"?\n\nThis will also attempt to delete its stored images.`
    );

    if (!confirmed) return;

    try {
        const isAdmin = await checkAdminAccess();

        if (!isAdmin) {
            throw new Error("Access denied.");
        }

        // Delete product row first.

        await tablesDB.deleteRow({
            databaseId: DATABASE_ID,
            tableId: PRODUCTS_TABLE_ID,
            rowId: productId
        });

        // Delete associated images.

        const imageIds = [];

        if (product.coverImageId) {
            imageIds.push(product.coverImageId);
        }

        if (Array.isArray(product.galleryImageIds)) {
            imageIds.push(...product.galleryImageIds);
        }

        for (const fileId of [...new Set(imageIds)]) {
            try {
                await storage.deleteFile(
                    BUCKET_ID,
                    fileId
                );

            } catch (error) {
                console.error(
                    "Failed to delete image:",
                    fileId,
                    error
                );
            }
        }

        if (editingCarId === productId) {
            resetProductForm();
        }

        alert("Product deleted successfully.");

        await loadVehicles();

    } catch (error) {
        console.error("Failed to delete product:", error);

        alert(
            error.message || "Unable to delete product."
        );
    }
}

// ========================================
// CANCEL EDITING
// ========================================

cancelEditBtn.addEventListener("click", () => {
    resetProductForm();
});

// ========================================
// TABLE ACTIONS
// ========================================

vehicleTableBody.addEventListener("click", async event => {

    const editButton = event.target.closest(
        ".edit-vehicle-btn"
    );

    const deleteButton = event.target.closest(
        ".delete-vehicle-btn"
    );

    if (editButton) {
        editVehicle(editButton.dataset.carId);
        return;
    }

    if (deleteButton) {
        await deleteVehicle(deleteButton.dataset.carId);
    }
});

// ========================================
// INITIAL AUTHENTICATION CHECK
// ========================================

(async () => {
    const isAdmin = await checkAdminAccess();

    if (isAdmin) {
        await loadVehicles();
    } else {
        console.log("Admin authentication required.");
    }
})();
