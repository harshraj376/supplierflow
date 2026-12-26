
import express from "express";
import mongoose from "mongoose";

const router = express.Router();

const DATACO_URI =
  process.env.DATACO_MONGO_URI ||
  "mongodb://127.0.0.1:27017/supplierflow_test";

const COLLECTION_NAME = "dataco_order_lines";

const OLLAMA_URL = "http://localhost:11434/api/chat";
const AI_MODEL = "qwen3:1.7b";

let connectionPromise;
let indexesPromise;

const getDataCoCollection = async () => {
  if (!connectionPromise) {
    connectionPromise = mongoose
      .createConnection(DATACO_URI, {
        serverSelectionTimeoutMS: 5000
      })
      .asPromise();
  }

  const connection = await connectionPromise;
  const collection = connection.collection(COLLECTION_NAME);

  if (!indexesPromise) {
    indexesPromise = Promise.all([
      collection.createIndex({ orderId: 1 }),
      collection.createIndex({ shippingMode: 1 }),
      collection.createIndex({ lateDeliveryRisk: 1 })
    ]);
  }

  await indexesPromise;

  return collection;
};

const isDataCoQuestion = (message, history = []) => {
  const text = [
    message,
    ...history.slice(-6).map((item) => item.content || "")
  ].join(" ");

  return /\b(dataco|data co|dataset|order-item|order item|shipping mode|late delivery risk|supply chain records|order records)\b/i.test(
    text
  );
};

const getDataCoAnalytics = async (collection) => {
  const [
    totalRecords,
    lateRecords,
    uniqueOrders,
    deliveryStatuses,
    shippingModes
  ] = await Promise.all([
    collection.countDocuments(),

    collection.countDocuments({
      lateDeliveryRisk: 1
    }),

    collection.aggregate(
      [
        { $group: { _id: "$orderId" } },
        { $count: "total" }
      ],
      { allowDiskUse: true }
    ).toArray(),

    collection.aggregate([
      {
        $group: {
          _id: "$deliveryStatus",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]).toArray(),

    collection.aggregate([
      {
        $group: {
          _id: "$shippingMode",
          totalRecords: { $sum: 1 },
          lateRecords: {
            $sum: {
              $cond: [
                { $eq: ["$lateDeliveryRisk", 1] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $project: {
          _id: 0,
          shippingMode: "$_id",
          totalRecords: 1,
          lateRecords: 1,
          latePercentage: {
            $round: [
              {
                $multiply: [
                  {
                    $divide: [
                      "$lateRecords",
                      "$totalRecords"
                    ]
                  },
                  100
                ]
              },
              2
            ]
          }
        }
      },
      { $sort: { latePercentage: -1 } }
    ]).toArray()
  ]);

  return {
    totalOrderItemRecords: totalRecords,
    uniqueOrders: uniqueOrders[0]?.total || 0,
    lateDeliveryRiskRecords: lateRecords,
    lateDeliveryRiskPercentage:
      totalRecords > 0
        ? Number(((lateRecords / totalRecords) * 100).toFixed(2))
        : 0,
    deliveryStatuses: deliveryStatuses.map((item) => ({
      status: item._id,
      count: item.count
    })),
    shippingModes
  };
};



const buildDirectAnswer = (message, analytics) => {
  const text = message.toLowerCase();

  // 1. Highest NUMBER of late records
  if (
    /largest number|highest number|most late|maximum number|largest count|highest count/.test(text) &&
    /shipping mode|late|delivery/.test(text)
  ) {
    const highest = [...analytics.shippingModes].sort(
      (a, b) => b.lateRecords - a.lateRecords
    )[0];

    return (
      `${highest.shippingMode} has the largest number of ` +
      `late-delivery records: ${highest.lateRecords.toLocaleString("en-IN")} ` +
      `out of ${highest.totalRecords.toLocaleString("en-IN")} records.`
    );
  }

  // 2. Shipping-mode percentage comparison
  if (
    /shipping mode|shipping modes|which mode|compare.*mode/.test(text)
  ) {
    const rows = analytics.shippingModes
      .map(
        (item) =>
          `${item.shippingMode}: ${item.latePercentage}% late ` +
          `(${item.lateRecords} of ${item.totalRecords} records)`
      )
      .join("\n");

    const highest = analytics.shippingModes[0];

    return (
      `Shipping mode late-delivery analysis:\n\n${rows}\n\n` +
      `Highest late-delivery rate: ${highest.shippingMode} ` +
      `at ${highest.latePercentage}%.`
    );
  }

  // 3. Late-delivery risk
  if (
    /late[-\s]+delivery[-\s]+risk|marked late|late risk|late records|late deliveries/.test(text)
  ) {
    return (
      `${analytics.lateDeliveryRiskRecords.toLocaleString("en-IN")} ` +
      `order-item records are marked as late-delivery risk. ` +
      `That is ${analytics.lateDeliveryRiskPercentage}% of all records.`
    );
  }

  // 4. Unique orders
  if (/unique orders|distinct orders/.test(text)) {
    return (
      `The DataCo dataset contains ${analytics.uniqueOrders.toLocaleString("en-IN")} ` +
      `unique orders and ${analytics.totalOrderItemRecords.toLocaleString("en-IN")} ` +
      `order-item records.`
    );
  }

  // 5. General record count
  if (
    /total records|how many records|dataset size|number of records/.test(text)
  ) {
    return (
      `The DataCo dataset contains ${analytics.totalOrderItemRecords.toLocaleString("en-IN")} ` +
      `order-item records and ${analytics.uniqueOrders.toLocaleString("en-IN")} unique orders.`
    );
  }

  return null;
};

const askOllamaAboutDataCo = async (message, analytics) => {
  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: AI_MODEL,
      stream: false,
      think: false,
      keep_alive: "30m",
      options: {
        temperature: 0.1,
        num_ctx: 8192,
        num_predict: 500
      },
      messages: [
        {
          role: "system",
          content: `
You are SupplierFlow AI.

Answer questions about the DataCo supply-chain dataset using
ONLY the database analytics provided in the next message.

Rules:
- Never invent counts, percentages, or records.
- Distinguish order-item records from unique orders.
- Shipping-mode percentages use order-item records as the denominator.
- A late record means lateDeliveryRisk equals 1.
- If the provided data cannot answer a question, say so.
- Be concise and use simple English.
- Do not confuse DataCo records with SupplierFlow suppliers,
  purchase orders, invoices, or deliveries.
`
        },
        {
          role: "user",
          content:
            `Database analytics:\n${JSON.stringify(analytics)}\n\n` +
            `Question: ${message}`
        }
      ]
    }),
    signal: AbortSignal.timeout(120000)
  });

  if (!response.ok) {
    throw new Error(`Ollama returned ${response.status}`);
  }

  const result = await response.json();

  return result.message?.content?.trim() || null;
};

// Intercepts DataCo questions before the existing AI chat route.
// Unrelated questions continue to the existing route using next().
router.post("/chat", async (req, res, next) => {
  const { message, history = [] } = req.body || {};

  if (typeof message !== "string" || !message.trim()) {
    return next();
  }

  if (!isDataCoQuestion(message, Array.isArray(history) ? history : [])) {
    return next();
  }

  try {
    const collection = await getDataCoCollection();
    const analytics = await getDataCoAnalytics(collection);

    const directAnswer = buildDirectAnswer(message, analytics);

    if (directAnswer) {
      return res.json({
        reply: directAnswer,
        source: "dataco_mongodb"
      });
    }

    const aiReply = await askOllamaAboutDataCo(message, analytics);

    return res.json({
      reply:
        aiReply ||
        `The dataset contains ${analytics.totalOrderItemRecords} order-item records.`,
      source: "dataco_mongodb_ollama",
      analytics
    });
  } catch (error) {
    console.error("DataCo AI error:", error.message);

    return res.status(503).json({
      error:
        "Unable to access the DataCo test database. Check that local MongoDB is running and that the DataCo collection exists."
    });
  }
});

export default router;
