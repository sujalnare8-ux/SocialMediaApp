import { useEffect, useRef, useState } from "react";
import { HubConnectionBuilder } from "@microsoft/signalr";
import api from "../api/api";
import { getMyId } from "../api/user";

const toDate = (s) => new Date(s.endsWith("Z") ? s : s + "Z");

export default function Chat() {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("Connecting...");

  const connRef = useRef(null);
  const selectedRef = useRef(null);
  const bottomRef = useRef(null);
  const myId = getMyId();

  useEffect(() => {
    api.get("/chat/users").then((res) => setUsers(res.data));
  }, []);

  useEffect(() => {
    const conn = new HubConnectionBuilder()
      .withUrl(`${import.meta.env.VITE_API_URL ?? "http://localhost:5165"}/hubs/chat`, {
        accessTokenFactory: () => localStorage.getItem("token"),
      })
      .withAutomaticReconnect()
      .build();

    conn.on("ReceiveMessage", (msg) => {
      const isMine = msg.senderId === myId;
      const partnerId = isMine ? msg.receiverId : msg.senderId;
      const open = selectedRef.current;

      if (open && partnerId === open) {
        // this conversation is open: show the message
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
        if (!isMine) api.post(`/chat/${partnerId}/read`);
      } else if (!isMine) {
        // another conversation: raise that person's unread badge
        setUsers((prev) =>
          prev.map((u) =>
            u.id === partnerId ? { ...u, unreadCount: (u.unreadCount || 0) + 1 } : u
          )
        );
      }
    });

    conn
      .start()
      .then(() => setStatus("Connected"))
      .catch(() => setStatus("Not connected"));

    connRef.current = conn;
    return () => {
      conn.stop();
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const openChat = async (user) => {
    setSelected(user);
    selectedRef.current = user.id;
    const res = await api.get(`/chat/${user.id}`);
    setMessages(res.data);
    await api.post(`/chat/${user.id}/read`);
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, unreadCount: 0 } : u))
    );
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !selected) return;
    try {
      await connRef.current.invoke("SendMessage", selected.id, text);
      setText("");
    } catch (err) {
      setStatus("Could not send. Check your connection.");
    }
  };

  return (
    <div>
      <div className="row spread">
        <h2>Chat</h2>
        <span className="muted">{status}</span>
      </div>

      <div className="chat-layout">
        <div className="card chat-users">
          <strong>People</strong>
          <div style={{ marginTop: 10 }}>
            {users.length === 0 && <span className="muted">No other users yet.</span>}
            {users.map((u) => (
              <button
                key={u.id}
                onClick={() => openChat(u)}
                className={selected?.id === u.id ? "btn-primary" : ""}
              >
                {u.displayName}
                {u.unreadCount > 0 && (
                  <span className="badge">{u.unreadCount}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          {!selected && <p className="muted">Pick a person to start chatting.</p>}
          {selected && (
            <>
              <strong>Chat with {selected.displayName}</strong>
              <div className="chat-box" style={{ marginTop: 8 }}>
                {messages.length === 0 && <span className="muted">No messages yet. Say hi!</span>}
                {messages.map((m) => (
                  <div
                    key={m.id}
                    style={{ textAlign: m.senderId === myId ? "right" : "left", margin: "8px 0" }}
                  >
                    <span className={"bubble " + (m.senderId === myId ? "me" : "them")}>
                      {m.content}
                    </span>
                    <div className="muted">{toDate(m.sentAt).toLocaleTimeString()}</div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={send} className="row">
                <input
                  style={{ marginBottom: 0 }}
                  placeholder="Type a message..."
                  value={text}
                  maxLength={1000}
                  onChange={(e) => setText(e.target.value)}
                />
                <button type="submit" className="btn-primary">Send</button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}