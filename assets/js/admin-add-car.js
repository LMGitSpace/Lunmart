let editingCarId = null;
const PAYMENT_FUNCTION_URL = "https://car-dealer-payment.appwrite.network/";
const account = new Appwrite.Account(client);
const teams = new Appwrite.Teams(client);
const ADMIN_TEAM_ID = "6b37b28b00301696e1f9";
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
const formTitle = document.querySelector("#adminPanel h2");
const submitButton = document.querySelector("#carForm button[type='submit']");
let loginEmail = "";
let loginUserId = "";
let allVehicles = [];

function showMessage(message, error = false) {
    loginMessage.textContent = message;
    loginMessage.style.color = error ? "#dc3545" : "#198754";
}

async function checkAdminAccess() {
    try {
        const user = await account.get();
        const result = await teams.list();
        const isAdmin = result.teams.some(team => team.$id === ADMIN_TEAM_ID);
        if (!isAdmin) {
            await account.deleteSession("current");
            adminLogin.style.display = "block";
            adminPanel.style.display = "none";
            showMessage("Access denied. You are not a Car Dealer administrator.", true);
            return false;
        }
        adminLogin.style.display = "none";
        adminPanel.style.display = "block";
        await loadVehicles();
        console.log("✅ Admin authenticated:", user.email);
        return true;
    } catch (error) {
        adminLogin.style.display = "block";
        adminPanel.style.display = "none";
        return false;
    }
}

sendOtpBtn.addEventListener("click", async () => {
    const email = adminEmail.value.trim();
    if (!email) {
        showMessage("Please enter your email address.", true);
        return;
    }
    sendOtpBtn.disabled = true;
    showMessage("Sending OTP...");
    try {
        const token = await account.createEmailToken(Appwrite.ID.unique(), email);
        loginEmail = email;
        loginUserId = token.userId;
        emailStep.style.display = "none";
        otpStep.style.display = "block";
        showMessage("OTP sent. Check your email.");
    } catch (error) {
        console.error(error);
        showMessage(error.message || "Unable to send OTP.", true);
    } finally {
        sendOtpBtn.disabled = false;
    }
});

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
        showMessage("Login successful.");
    } catch (error) {
        console.error(error);
        showMessage(error.message || "Invalid OTP.", true);
    } finally {
        verifyOtpBtn.disabled = false;
    }
});

backToEmailBtn.addEventListener("click", () => {
    otpStep.style.display = "none";
    emailStep.style.display = "block";
    adminOtp.value = "";
    showMessage("");
});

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
    loginEmail = "";
    loginUserId = "";
    editingCarId = null;
    showMessage("You have been logged out.");
});

carForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        const isAdmin = await checkAdminAccess();
        if (!isAdmin) {
            alert("Access denied.");
            return;
        }
       const name = document.getElementById("productName").value.trim();
const sku = document.getElementById("sku").value.trim();
const category = document.getElementById("category").value.trim();
const brand = document.getElementById("brand").value.trim();

const price = Number(document.getElementById("price").value);

const compareAtPrice = Number(
    document.getElementById("compareAtPrice").value || 0
);

const stockQuantity = Number(
    document.getElementById("stockQuantity").value || 0
);

const existingProduct = editingCarId
    ? allVehicles.find(product => product.$id === editingCarId)
    : null;

const status = existingProduct?.status || "Available";
const color = document.getElementById("color").value.trim();

const description = document.getElementById("description").value.trim();

const featured = document.getElementById("featured").checked;

const coverFile = document.getElementById("coverImage").files[0];
const galleryFiles = Array.from(
    document.getElementById("galleryImages").files
);

        if (!editingCarId && !coverFile) {
            alert("Please select a cover image.");
            return;
        }
        if (galleryFiles.length > 7) {
            alert("Maximum 7 gallery images allowed.");
            return;
        }

        let coverImageId;
        let galleryImageIds;

        if (editingCarId) {
            const existingCar = allVehicles.find(vehicle => vehicle.$id === editingCarId);
            if (!existingCar) {
                throw new Error("Vehicle being edited was not found.");
            }

            coverImageId = existingCar.coverImageId || null;
            galleryImageIds = existingCar.galleryImageIds || [];

            if (coverFile) {
                const coverUpload = await storage.createFile(
                    BUCKET_ID,
                    Appwrite.ID.unique(),
                    coverFile
                );
                coverImageId = coverUpload.$id;
            }

            if (galleryFiles.length > 0) {
                galleryImageIds = [];
                for (const file of galleryFiles) {
                    const upload = await storage.createFile(
                        BUCKET_ID,
                        Appwrite.ID.unique(),
                        file
                    );
                    galleryImageIds.push(upload.$id);
                }
            }

            await databases.updateDocument(
                DATABASE_ID,
                CARS_COLLECTION_ID,
                editingCarId,
                {
    name,
    sku,
    category,
    brand,
    price,
    compareAtPrice,
    stockQuantity,
    color,
    description,
    status,
    featured,
    coverImageId,
    galleryImageIds
}
            );

            alert("Product updated successfully!");
        } else {
            const coverUpload = await storage.createFile(
                BUCKET_ID,
                Appwrite.ID.unique(),
                coverFile
            );

            galleryImageIds = [];

            for (const file of galleryFiles) {
                const upload = await storage.createFile(
                    BUCKET_ID,
                    Appwrite.ID.unique(),
                    file
                );
                galleryImageIds.push(upload.$id);
            }

            await databases.createDocument(
                DATABASE_ID,
                CARS_COLLECTION_ID,
                Appwrite.ID.unique(),
                {
    name,
    sku,
    category,
    brand,
    price,
    compareAtPrice,
    stockQuantity,
    color,
    description,
    status,
    featured,
    coverImageId,
    galleryImageIds
}
            );

            alert("Product added successfully!");
        }

        editingCarId = null;
        carForm.reset();

        if (formTitle) {
            formTitle.textContent = "Add Product";
        }

        if (submitButton) {
            submitButton.textContent = "Save Product";
        }

        await loadVehicles();
    } catch (error) {
        console.error(error);
        alert(error.message || "Something went wrong.");
    }
});

async function loadVehicles() {
    if (!vehicleTableBody) return;

    vehicleTableBody.innerHTML = `<tr><td colspan="9" class="table-message">Loading vehicles...</td></tr>`;

    try {
        const result = await databases.listDocuments(
            DATABASE_ID,
            CARS_COLLECTION_ID
        );

        allVehicles = result.documents || [];
        renderVehicleTable();
    } catch (error) {
        console.error("Failed to load vehicles:", error);
        vehicleTableBody.innerHTML = `<tr><td colspan="9" class="table-message">Unable to load vehicles.</td></tr>`;
    }
}

function renderVehicleTable() {
    const searchTerm = vehicleSearch.value.trim().toLowerCase();
    const selectedStatus = vehicleStatusFilter.value;

    const filteredProducts = allVehicles.filter(product => {
        const searchableText = [
            product.name,
            product.sku,
            product.category,
            product.brand,
            product.color
        ].join(" ").toLowerCase();

        const matchesSearch =
            !searchTerm || searchableText.includes(searchTerm);

        const matchesStatus =
            selectedStatus === "all" ||
            product.status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    if (!filteredProducts.length) {
        vehicleTableBody.innerHTML = `
            <tr>
                <td colspan="10" class="table-message">
                    No products found.
                </td>
            </tr>
        `;
        return;
    }

    vehicleTableBody.innerHTML = filteredProducts.map(product => {
        const statusClass =
            product.status === "Available"
                ? "status-available"
                : product.status === "Reserved"
                    ? "status-reserved"
                    : product.status === "Payment Pending"
                        ? "status-pending"
                        : "status-other";

        return `
            <tr>
                <td class="vehicle-name">${product.name || "—"}</td>

                <td>${product.sku || "—"}</td>

                <td>${product.category || "—"}</td>

                <td>${product.brand || "—"}</td>

                <td>₦${Number(product.price || 0).toLocaleString()}</td>

                <td>${Number(product.stockQuantity || 0).toLocaleString()}</td>

                <td>${product.color || "—"}</td>

                <td>
                    <span class="status-badge ${statusClass}">
                        ${product.status || "Unknown"}
                    </span>
                </td>

                <td>${product.featured ? "Yes" : "No"}</td>

                <td class="vehicle-actions">
                    ${product.status !== "Reserved" ? `
                        <button
                            type="button"
                            class="edit-vehicle-btn"
                            data-car-id="${product.$id}"
                        >Edit</button>

                        <button
                            type="button"
                            class="reset-vehicle-btn"
                            data-car-id="${product.$id}"
                        >Reset</button>
                    ` : ""}

                    <button
                        type="button"
                        class="delete-vehicle-btn"
                        data-car-id="${product.$id}"
                    >Delete</button>
                </td>
            </tr>
        `;
    }).join("");
}

vehicleSearch.addEventListener("input", renderVehicleTable);
vehicleStatusFilter.addEventListener("change", renderVehicleTable);

function editVehicle(carId) {
    const car = allVehicles.find(vehicle => vehicle.$id === carId);

    if (!car) {
        console.error("Vehicle not found:", carId);
        return;
    }

   document.getElementById("productName").value = car.name || "";
document.getElementById("sku").value = car.sku || "";
document.getElementById("category").value = car.category || "";
document.getElementById("brand").value = car.brand || "";

document.getElementById("price").value = car.price ?? "";
document.getElementById("compareAtPrice").value = car.compareAtPrice ?? 0;
document.getElementById("stockQuantity").value = car.stockQuantity ?? 0;

document.getElementById("status").value = car.status || "Active";
document.getElementById("color").value = car.color || "";
document.getElementById("description").value = car.description || "";

document.getElementById("featured").checked = Boolean(car.featured);

    editingCarId = carId;

    if (formTitle) {
        formTitle.textContent = "Edit Product";
    }

    if (submitButton) {
        submitButton.textContent = "Save Product";
    }

    carForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

async function deleteVehicle(carId) {
    const car = allVehicles.find(vehicle => vehicle.$id === carId);

    if (!car) {
        alert("Vehicle not found.");
        return;
    }

    const vehicleName = `${car.year || ""} ${car.make || ""} ${car.model || ""}`.trim();

    const confirmed = confirm(
        `Are you sure you want to permanently delete ${vehicleName}?\n\nThis will also delete its stored images.`
    );

    if (!confirmed) {
        return;
    }

    try {
        const isAdmin = await checkAdminAccess();

        if (!isAdmin) {
            alert("Access denied.");
            return;
        }

        const imageIds = [];

        if (car.coverImageId) {
            imageIds.push(car.coverImageId);
        }

        if (Array.isArray(car.galleryImageIds)) {
            imageIds.push(...car.galleryImageIds);
        }

        for (const fileId of imageIds) {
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

        await databases.deleteDocument(
            DATABASE_ID,
            CARS_COLLECTION_ID,
            carId
        );

        alert("Vehicle deleted successfully.");

        await loadVehicles();

    } catch (error) {
        console.error("Failed to delete vehicle:", error);

        alert(
            error.message ||
            "Unable to delete vehicle."
        );
    }
}

async function resetVehicle(carId) {
    const car = allVehicles.find(vehicle => vehicle.$id === carId);
    if (!car) {
        alert("Vehicle not found.");
        return;
    }

    const vehicleName = `${car.year || ""} ${car.make || ""} ${car.model || ""}`.trim();

    if (car.status === "Available") {
        alert(`${vehicleName} is already Available.`);
        return;
    }

    const confirmed = confirm(
        `Reset ${vehicleName} to Available?\n\nThis will release any active payment hold.`
    );
    if (!confirmed) return;

    try {
        const isAdmin = await checkAdminAccess();
        if (!isAdmin) {
            alert("Access denied.");
            return;
        }

       const jwtResult = await account.createJWT();

const response = await fetch(PAYMENT_FUNCTION_URL, {
    method: "POST",
    headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${jwtResult.jwt}`,
        "X-Appwrite-User-JWT": jwtResult.jwt
    },
            body: JSON.stringify({
                action: "admin-reset",
                carId
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to reset vehicle.");
        }

        alert("Vehicle reset to Available successfully.");
        await loadVehicles();
    } catch (error) {
        console.error("Failed to reset vehicle:", error);
        alert(error.message || "Unable to reset vehicle.");
    }
}

vehicleTableBody.addEventListener("click", async event => {
    const editButton = event.target.closest(".edit-vehicle-btn");
    const resetButton = event.target.closest(".reset-vehicle-btn");
    const deleteButton = event.target.closest(".delete-vehicle-btn");

    if (editButton) {
        editVehicle(editButton.dataset.carId);
        return;
    }

    if (resetButton) {
        await resetVehicle(resetButton.dataset.carId);
        return;
    }

    if (deleteButton) {
        await deleteVehicle(deleteButton.dataset.carId);
    }
});

(async () => {
    const isAdmin = await checkAdminAccess();

    if (!isAdmin) {
        console.log("🔒 Admin authentication required.");
    }
})();
