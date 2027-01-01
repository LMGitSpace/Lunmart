
// ============================
// Lunmart Appwrite Configuration
// ============================

/**const client = new Appwrite.Client();

client
    .setEndpoint("https://fra.cloud.appwrite.io/v1")
    .setProject("6b379a0c000af8edb11d");

// Appwrite services
const databases = new Appwrite.Databases(client);
const tablesDB = new Appwrite.TablesDB(client);
const storage = new Appwrite.Storage(client);

// Appwrite IDs
const DATABASE_ID = "6b37a5500039bbb943fd";
const PRODUCTS_TABLE_ID = "6b37a6d3002b6524026c";
const BUCKET_ID = "product-images";

console.log("Lunmart Appwrite Connected");**/











// ============================
// Appwrite Configuration
// ============================

/* const client = new Appwrite.Client();

client
    .setEndpoint("https://fra.cloud.appwrite.io/v1") // Replace if yours is different
    .setProject("6a5e53fe003d5c21264b");

// Services
const databases = new Appwrite.Databases(client);

// IDs
const DATABASE_ID = "6a5e55c600120ce8b813";
const CARS_COLLECTION_ID = "cars";

console.log("✅ Appwrite Connected"); */







const client = new Appwrite.Client();

client
    .setEndpoint("https://fra.cloud.appwrite.io/v1")
    .setProject("6b379a0c000af8edb11d");

const databases = new Appwrite.Databases(client);
const storage = new Appwrite.Storage(client);

const DATABASE_ID = "6b37a5500039bbb943fd";
const CARS_COLLECTION_ID = "6b37a6d3002b6524026c";
const BUCKET_ID = "product-images";

console.log("✅ Appwrite Connected");
