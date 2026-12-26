
import fs from "fs";
import os from "os";
import path from "path";
import mongoose from "mongoose";
import { parse } from "csv-parse";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const LOCAL_MONGO_URI =
  "mongodb://127.0.0.1:27017/supplierflow_test";

const CSV_PATH = path.join(
  os.homedir(),
  "supplierflow-test-data",
  "dataco",
  "DataCoSupplyChain_Clean.csv"
);

const TEST_DB = "supplierflow_test";
const COLLECTION = "dataco_order_lines";
const BATCH_SIZE = 1000;

// --------------------------------------------------
// DATA CONVERSION HELPERS
// --------------------------------------------------

function toText(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  return String(value).trim();
}

function toNumber(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const number = Number(String(value).replace(/,/g, ""));

  return Number.isFinite(number) ? number : null;
}

function toDate(value) {
  if (!value) return null;

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

// --------------------------------------------------
// CSV ROW TRANSFORMATION
// --------------------------------------------------

function transformRow(row) {
  return {
    type: toText(row["Type"]),

    daysForShippingReal: toNumber(
      row["Days for shipping (real)"]
    ),

    daysForShipmentScheduled: toNumber(
      row["Days for shipment (scheduled)"]
    ),

    deliveryStatus: toText(row["Delivery Status"]),

    lateDeliveryRisk: toNumber(
      row["Late_delivery_risk"]
    ),

    categoryName: toText(row["Category Name"]),

    departmentName: toText(row["Department Name"]),

    market: toText(row["Market"]),

    orderCity: toText(row["Order City"]),

    orderCountry: toText(row["Order Country"]),

    orderDate: toDate(row["order date (DateOrders)"]),

    orderId: toNumber(row["Order Id"]),

    orderItemDiscount: toNumber(
      row["Order Item Discount"]
    ),

    orderItemDiscountRate: toNumber(
      row["Order Item Discount Rate"]
    ),

    orderItemId: toNumber(
      row["Order Item Id"]
    ),

    orderItemProductPrice: toNumber(
      row["Order Item Product Price"]
    ),

    orderItemQuantity: toNumber(
      row["Order Item Quantity"]
    ),

    sales: toNumber(row["Sales"]),

    orderItemTotal: toNumber(
      row["Order Item Total"]
    ),

    orderProfitPerOrder: toNumber(
      row["Order Profit Per Order"]
    ),

    orderRegion: toText(row["Order Region"]),

    orderState: toText(row["Order State"]),

    orderStatus: toText(row["Order Status"]),

    productName: toText(row["Product Name"]),

    productPrice: toNumber(row["Product Price"]),

    productStatus: toNumber(row["Product Status"]),

    shippingDate: toDate(
      row["shipping date (DateOrders)"]
    ),

    shippingMode: toText(row["Shipping Mode"])
  };
}

// --------------------------------------------------
// IMPORT FUNCTION
// --------------------------------------------------

async function importDataCo() {
  let connection;

  try {
    // Check that the CSV file exists.
    if (!fs.existsSync(CSV_PATH)) {
      throw new Error(`CSV file not found: ${CSV_PATH}`);
    }

    console.log("Connecting to local MongoDB...");
    console.log(`Database: ${TEST_DB}`);

    // IMPORTANT: This connects to LOCAL MongoDB.
    // It does not use your Atlas MONGO_URI.

    connection = await mongoose
      .createConnection(LOCAL_MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
        maxPoolSize: 10
      })
      .asPromise();

    console.log("Connected to supplierflow_test");

    const collection = connection.db.collection(COLLECTION);

    // Safety check: never overwrite existing imported records.
    const existingCount = await collection.countDocuments();

    if (existingCount > 0) {
      throw new Error(
        `Import stopped: ${existingCount} records already exist in ${COLLECTION}. Nothing was deleted.`
      );
    }

    console.log("Starting CSV import...");

    const parser = fs
      .createReadStream(CSV_PATH)
      .pipe(
        parse({
          columns: true,
          skip_empty_lines: true,
          trim: true,
          bom: true
        })
      );

    let batch = [];
    let importedCount = 0;

    for await (const row of parser) {
      const document = transformRow(row);

      batch.push(document);

      if (batch.length >= BATCH_SIZE) {
        await collection.insertMany(batch);

        importedCount += batch.length;
        console.log(`Imported ${importedCount} records...`);

        batch = [];
      }
    }

    // Insert the remaining records.
    if (batch.length > 0) {
      await collection.insertMany(batch);

      importedCount += batch.length;
      console.log(`Imported ${importedCount} records...`);
    }

    // Verify the final collection count.
    const finalCount = await collection.countDocuments();

    console.log("--------------------------------");
    console.log("IMPORT COMPLETED SUCCESSFULLY");
    console.log(`Database: ${TEST_DB}`);
    console.log(`Collection: ${COLLECTION}`);
    console.log(`Imported records: ${importedCount}`);
    console.log(`Verified records: ${finalCount}`);
    console.log("--------------------------------");

  } catch (error) {
    console.error("\nIMPORT FAILED:");
    console.error(error.message);

    process.exitCode = 1;

  } finally {
    if (connection) {
      await connection.close();
      console.log("MongoDB connection closed.");
    }
  }
}

// --------------------------------------------------
// START IMPORT
// --------------------------------------------------

importDataCo();
