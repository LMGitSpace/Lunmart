
// ============================
// Lunmart Appwrite Configuration
// ============================

const client = new Appwrite.Client();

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

console.log("Lunmart Appwrite Connected");
