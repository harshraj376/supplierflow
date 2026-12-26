
import express from "express";
import mongoose from "mongoose";
import Chat from "../models/Chat.js";

const router = express.Router();

// Get all conversations
router.get("/", async (req, res) => {
  try {
    const chats = await Chat.find()
      .select("title createdAt updatedAt")
      .sort({ updatedAt: -1 })
      .lean();

    res.json(chats);
  } catch (error) {
    console.error("Fetch chats error:", error.message);
    res.status(500).json({
      error: "Unable to retrieve chats.",
    });
  }
});

// Create a new conversation
router.post("/", async (req, res) => {
  try {
    const chat = await Chat.create({
      title: "New Chat",
      messages: [],
    });

    res.status(201).json(chat);
  } catch (error) {
    console.error("Create chat error:", error.message);
    res.status(500).json({
      error: "Unable to create a new chat.",
    });
  }
});

// Get one conversation with its messages
router.get("/:chatId", async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(400).json({
        error: "Invalid chat ID.",
      });
    }

    const chat = await Chat.findById(chatId);

    if (!chat) {
      return res.status(404).json({
        error: "Chat not found.",
      });
    }

    res.json(chat);
  } catch (error) {
    console.error("Fetch chat error:", error.message);
    res.status(500).json({
      error: "Unable to retrieve this chat.",
    });
  }
});

// Save messages to a conversation
router.post("/:chatId/messages", async (req, res) => {
  try {
    const { chatId } = req.params;
    const { messages } = req.body;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(400).json({
        error: "Invalid chat ID.",
      });
    }

    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 2) {
      return res.status(400).json({
        error: "Please provide one or two messages.",
      });
    }

    const validMessages = messages.every(
      (message) =>
        ["user", "assistant"].includes(message.role) &&
        typeof message.content === "string" &&
        message.content.trim().length > 0
    );

    if (!validMessages) {
      return res.status(400).json({
        error: "Invalid message data.",
      });
    }

    const chat = await Chat.findById(chatId);

    if (!chat) {
      return res.status(404).json({
        error: "Chat not found.",
      });
    }

    for (const message of messages) {
      chat.messages.push({
        role: message.role,
        content: message.content.trim().slice(0, 10000),
      });
    }

    // Use the first user message as the conversation title
    if (chat.title === "New Chat") {
      const firstUserMessage = chat.messages.find(
        (message) => message.role === "user"
      );

      if (firstUserMessage) {
        chat.title =
          firstUserMessage.content.length > 45
            ? firstUserMessage.content.slice(0, 45) + "..."
            : firstUserMessage.content;
      }
    }

    await chat.save();

    res.json({
      success: true,
      chat,
    });
  } catch (error) {
    console.error("Save messages error:", error.message);
    res.status(500).json({
      error: "Unable to save messages.",
    });
  }
});

// Rename a conversation
router.patch("/:chatId", async (req, res) => {
  try {
    const { chatId } = req.params;
    const { title } = req.body;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(400).json({
        error: "Invalid chat ID.",
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        error: "Please provide a valid title.",
      });
    }

    const chat = await Chat.findByIdAndUpdate(
      chatId,
      { title: title.trim().slice(0, 80) },
     
    );

    if (!chat) {
      return res.status(404).json({
        error: "Chat not found.",
      });
    }

    res.json(chat);
  } catch (error) {
    console.error("Rename chat error:", error.message);
    res.status(500).json({
      error: "Unable to rename chat.",
    });
  }
});

// Delete a conversation
router.delete("/:chatId", async (req, res) => {
  try {
    const { chatId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(chatId)) {
      return res.status(400).json({
        error: "Invalid chat ID.",
      });
    }

    const chat = await Chat.findByIdAndDelete(chatId);

    if (!chat) {
      return res.status(404).json({
        error: "Chat not found.",
      });
    }

    res.json({
      success: true,
      message: "Chat deleted successfully.",
    });
  } catch (error) {
    console.error("Delete chat error:", error.message);
    res.status(500).json({
      error: "Unable to delete chat.",
    });
  }
});

export default router;
