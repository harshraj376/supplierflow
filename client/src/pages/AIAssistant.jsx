
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  Sparkles,
  Plus,
  MessageSquare,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  LoaderCircle,
  Menu,
} from "lucide-react";
import "./AIAssistant.css";

const API = "http://localhost:5050/api";

const suggestions = [
  "Give me a summary of my procurement data.",
  "Which suppliers have both delayed deliveries and unpaid invoices?",  "How many invoices are unpaid?",
  "Which purchase orders are pending?",
];

function AIAssistant() {
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Scroll to the latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Load previous conversations when the page opens
  useEffect(() => {
    loadChats();
  }, []);

  async function loadChats() {
    try {
      setPageLoading(true);

      const response = await fetch(`${API}/chats`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load conversations.");
      }

      setChats(data);

      // Open the most recent conversation automatically
      if (data.length > 0) {
        await openChat(data[0]._id);
      } else {
        setActiveChatId(null);
        setMessages([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPageLoading(false);
    }
  }

  // Open an existing conversation
  async function openChat(chatId) {
    try {
      const response = await fetch(`${API}/chats/${chatId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to open conversation.");
      }

      setActiveChatId(data._id);
      setMessages(data.messages || []);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  // Start a fresh conversation
  function handleNewChat() {
    if (loading) return;

    setActiveChatId(null);
    setMessages([]);
    setInput("");
    setError("");

    inputRef.current?.focus();
  }

  // Delete a conversation
  async function handleDeleteChat(chatId) {
    if (loading) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API}/chats/${chatId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete conversation.");
      }

      const updatedChats = chats.filter((chat) => chat._id !== chatId);
      setChats(updatedChats);

      if (activeChatId === chatId) {
        if (updatedChats.length > 0) {
          await openChat(updatedChats[0]._id);
        } else {
          setActiveChatId(null);
          setMessages([]);
        }
      }
    } catch (err) {
      setError(err.message);
    }
  }

  // Send a message to SupplierFlow AI
  async function sendMessage(text) {
    const message = text.trim();

    if (!message || loading) return;

    setInput("");
    setError("");
    setLoading(true);

    const userMessage = {
      role: "user",
      content: message,
    };

    const previousMessages = messages;
        let replied = false;

    setMessages((previous) => [...previous, userMessage]);

    try {
      let chatId = activeChatId;

      // Create a MongoDB conversation when starting a new chat
      if (!chatId) {
        const createResponse = await fetch(`${API}/chats`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({}),
        });

        const newChat = await createResponse.json();

        if (!createResponse.ok) {
          throw new Error(newChat.error || "Unable to create conversation.");
        }

        chatId = newChat._id;
        setActiveChatId(chatId);
      }

      // Send the current message and previous conversation to AI
      const aiResponse = await fetch(`${API}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          history: previousMessages.map((item) => ({
            role: item.role,
            content: item.content,
          })),
        }),
      });

      const aiData = await aiResponse.json();

      if (!aiResponse.ok) {
        throw new Error(aiData.error || "AI response failed.");
      }

      const assistantMessage = {
        role: "assistant",
        content: aiData.reply,
      };

      // Display the AI response
      setMessages((previous) => [...previous, assistantMessage]);
            replied = true;

      // Save both messages in MongoDB
      const saveResponse = await fetch(
        `${API}/chats/${chatId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: [userMessage, assistantMessage],
          }),
        }
      );

      const saveData = await saveResponse.json();

      if (!saveResponse.ok) {
        throw new Error(saveData.error || "Unable to save conversation.");
      }

      // Refresh sidebar titles and ordering
      const chatsResponse = await fetch(`${API}/chats`);
      const chatsData = await chatsResponse.json();

      if (chatsResponse.ok) {
        setChats(chatsData);
      }
        } catch (err) {
      setError(err.message);

      // Undo the question only if no answer arrived
      if (!replied) {
        setMessages((previous) =>
          previous.filter((item) => item !== userMessage)
        );
        setInput(message);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage(input);
  }

  return (
    <main className="ai-layout">
      {/* Sidebar */}
      <aside className={`ai-sidebar ${sidebarOpen ? "open" : "closed"}`}>
        {sidebarOpen && (
  <div className="ai-sidebar-header">
    <div className="ai-sidebar-brand">
      <div className="ai-brand-icon">
        <Bot size={21} />
      </div>
      <span>SupplierFlow AI</span>
    </div>

    <button
      className="ai-icon-button sidebar-toggle"
      onClick={() => setSidebarOpen(false)}
      title="Close sidebar"
    >
      <PanelLeftClose size={19} />
    </button>
  </div>
)}

        <button
          className="ai-new-chat"
          onClick={handleNewChat}
          disabled={loading}
        >
          <Plus size={18} />
          {sidebarOpen && <span>New Chat</span>}
        </button>

        {sidebarOpen && (
          <>
            <div className="ai-history-heading">YOUR CONVERSATIONS</div>

            <div className="ai-chat-history">
              {pageLoading ? (
                <div className="ai-sidebar-loading">
                  <LoaderCircle size={16} className="ai-spinner" />
                  Loading chats...
                </div>
              ) : chats.length === 0 ? (
                <p className="ai-no-chats">No conversations yet.</p>
              ) : (
                chats.map((chat) => (
                  <div
                    key={chat._id}
                    className={`ai-history-item ${
                      activeChatId === chat._id ? "active" : ""
                    }`}
                  >
                    <button
                      className="ai-history-select"
                      onClick={() => openChat(chat._id)}
                      disabled={loading}
                      title={chat.title}
                    >
                      <MessageSquare size={16} />
                      <span>{chat.title}</span>
                    </button>

                    <button
                      className="ai-delete-chat"
                      onClick={() => handleDeleteChat(chat._id)}
                      disabled={loading}
                      title="Delete conversation"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        <div className="ai-sidebar-footer">
          <span className="ai-sidebar-footer-dot" />
          {sidebarOpen && <span>Connected to SupplierFlow</span>}
        </div>
      </aside>

      {/* Main chat area */}
      <section className="ai-main">
        <header className="ai-topbar">
          <div className="ai-topbar-left">
            {!sidebarOpen && (
              <button
                className="ai-icon-button"
                onClick={() => setSidebarOpen(true)}
                title="Open sidebar"
              >
                <PanelLeftOpen size={20} />
              </button>
            )}

            <div>
              <h1>AI Assistant</h1>
              <p>Ask questions about your business data</p>
            </div>
          </div>

          <div className="ai-topbar-status">
            <span className="ai-status-dot" />
            Welcome Harsh
          </div>
        </header>

        <div className="ai-chat-area">
          {pageLoading ? (
            <div className="ai-page-loading">
              <LoaderCircle size={28} className="ai-spinner" />
              <p>Loading your conversations...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="ai-welcome-screen">
              <div className="ai-welcome-icon">
                <Sparkles size={30} />
              </div>

              <h2>How can I help you today?</h2>

              <p>
                Your AI-powered procurement assistant is ready to analyse
                your SupplierFlow business data.
              </p>

              <div className="ai-suggestion-grid">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    className="ai-suggestion-card"
                    onClick={() => sendMessage(suggestion)}
                    disabled={loading}
                  >
                    <Sparkles size={16} />
                    <span>{suggestion}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="ai-messages">
              {messages.map((msg, index) => (
                <div
                  key={`${activeChatId}-${index}`}
                  className={`ai-message-row ${msg.role}`}
                >
                  {msg.role === "assistant" && (
                    <div className="ai-message-avatar">
                      <Bot size={18} />
                    </div>
                  )}

                  <div className="ai-message-content">
                    {msg.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="ai-message-row assistant">
                  <div className="ai-message-avatar">
                    <Bot size={18} />
                  </div>

                  <div className="ai-message-content ai-thinking">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div className="ai-error">
            {error}
            <button onClick={() => setError("")}>Dismiss</button>
          </div>
        )}

        {/* Message input */}
        <div className="ai-input-wrapper">
          <form className="ai-input-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              placeholder="Message SupplierFlow AI..."
              value={input}
              onChange={(event) => setInput(event.target.value)}
              disabled={loading || pageLoading}
            />

            <button
              type="submit"
              disabled={loading || !input.trim() || pageLoading}
              title="Send message"
            >
              {loading ? (
                <LoaderCircle size={19} className="ai-spinner" />
              ) : (
                <Send size={19} />
              )}
            </button>
          </form>

          <p className="ai-input-disclaimer">
            SupplierFlow AI can make mistakes. Verify important business data.
          </p>
        </div>
      </section>
    </main>
  );
}

export default AIAssistant;
