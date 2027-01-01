const client = new Appwrite.Client();

client
    .setEndpoint("https://fra.cloud.appwrite.io/v1")
    .setProject("6b379a0c000af8edb11d");

const tablesDB = new Appwrite.TablesDB(client);
const storage = new Appwrite.Storage(client);
const account = new Appwrite.Account(client);
const teams = new Appwrite.Teams(client);

const DATABASE_ID = "6b37a5500039bbb943fd";
const PRODUCTS_TABLE_ID = "6b37a6d3002b6524026c";
const BUCKET_ID = "product-images";

console.log("Lunmart Appwrite Connected");
