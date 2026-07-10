"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { Toaster } from "sonner";
import {
  Headset,
  Loader2,
  LogIn,
  MessageCircle,
  Send,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-store";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender?: { id: string; name: string; email: string; role: string };
}

interface Conversation {
  id: string;
  customerId: string;
}

export function SupportChatWidget() {
  const user = useAuth((s) => s.user);
  const navigate = useAuth((s) => s.navigate);

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  const isCustomer = user?.role === "CUSTOMER";
  const isStaff = user?.role === "SUPER_ADMIN" || user?.role === "SUB_AGENT";
  const isLoggedIn = !!user;

  // open conversation + initial load (only for customers)
  useEffect(() => {
    mountedRef.current = true;
    if (!open || !isCustomer || !user) {
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        // find existing conversation
        let convId: string | null = null;
        const listRes = await fetch("/api/messages/conversations", {
          headers: { "x-user-id": user.id },
        });
        const listData = await listRes.json().catch(() => ({ conversations: [] }));
        if (listRes.ok && Array.isArray(listData.conversations) && listData.conversations.length > 0) {
          convId = listData.conversations[0].id;
        } else {
          // create new
          const createRes = await fetch("/api/messages/conversations", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-user-id": user.id },
            body: JSON.stringify({ subject: "Support chat" }),
          });
          const createData = await createRes.json().catch(() => ({} as { conversation?: Conversation }));
          if (createRes.ok && createData.conversation) {
            convId = createData.conversation.id;
          }
        }
        if (cancelled || !convId) return;
        setConversationId(convId);
        await loadMessages(convId, user.id);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, isCustomer, user]);

  // load messages helper
  async function loadMessages(convId: string, uid: string) {
    try {
      const res = await fetch(`/api/messages/conversations/${convId}`, {
        headers: { "x-user-id": uid },
      });
      const data = await res.json().catch(() => ({ messages: [] }));
      if (mountedRef.current && res.ok && Array.isArray(data.messages)) {
        setMessages(data.messages as ChatMessage[]);
      }
    } catch {
      /* silent */
    }
  }

  // poll for new messages every 3s (customers only)
  useEffect(() => {
    if (!open || !isCustomer || !user || !conversationId) {
      return;
    }
    pollRef.current = setInterval(() => {
      loadMessages(conversationId, user.id);
    }, 3000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = null;
    };
  }, [open, isCustomer, user, conversationId]);

  // auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function handleSend() {
    const body = input.trim();
    if (!body || !conversationId || !user) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages/send", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": user.id },
        body: JSON.stringify({ conversationId, body }),
      });
      const data = await res.json().catch(() => ({} as { error?: string }));
      if (!res.ok) {
        toast.error(data?.error || "Failed to send message");
        return;
      }
      setInput("");
      await loadMessages(conversationId, user.id);
    } catch {
      toast.error("Network error");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <Toaster richColors position="top-center" />
      <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="nx-glass rounded-2xl w-80 h-96 flex flex-col overflow-hidden nx-glow"
            >
              {/* header */}
              <div className="nx-brand-gradient px-4 py-3 flex items-center justify-between text-white">
                <div className="flex items-center gap-2">
                  <Headset className="size-4" />
                  <div>
                    <div className="text-sm font-bold leading-none">NEXTRADEPRO Support</div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <span className="relative flex size-1.5">
                        <span className="absolute inline-flex size-full rounded-full bg-emerald-300 opacity-75 animate-ping" />
                        <span className="relative inline-flex size-1.5 rounded-full bg-emerald-300" />
                      </span>
                      <span className="text-[10px] opacity-90">Online · replies in ~2 min</span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 hover:bg-white/15"
                >
                  <X className="size-4" />
                </button>
              </div>

              {/* body */}
              <div className="flex-1 min-h-0 flex flex-col">
                {!isLoggedIn ? (
                  <div className="flex-1 grid place-items-center p-6 text-center">
                    <div>
                      <Headset className="size-8 text-cyan-300 mx-auto mb-2" />
                      <div className="text-sm font-semibold text-white">Login to chat with support</div>
                      <p className="text-xs text-muted-foreground mt-1 mb-4">
                        You need an account to start a conversation.
                      </p>
                      <Button
                        size="sm"
                        className="nx-brand-gradient text-white"
                        onClick={() => navigate("login")}
                      >
                        <LogIn className="size-3.5 mr-1.5" /> Login
                      </Button>
                    </div>
                  </div>
                ) : isStaff ? (
                  <div className="flex-1 grid place-items-center p-6 text-center">
                    <div>
                      <Headset className="size-8 text-violet-300 mx-auto mb-2" />
                      <div className="text-sm font-semibold text-white">Read-only mode</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Staff use the admin panel to respond to customer conversations.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div
                      ref={scrollRef}
                      className="flex-1 overflow-y-auto nx-scroll p-3 space-y-2"
                    >
                      {loading ? (
                        <div className="grid place-items-center h-full">
                          <Loader2 className="size-5 animate-spin text-cyan-300" />
                        </div>
                      ) : messages.length === 0 ? (
                        <div className="grid place-items-center h-full text-center px-4">
                          <div>
                            <MessageCircle className="size-6 text-muted-foreground mx-auto mb-2" />
                            <div className="text-xs text-muted-foreground">
                              Say hello! Our support team is here to help.
                            </div>
                          </div>
                        </div>
                      ) : (
                        messages.map((m) => {
                          const mine = m.senderId === user!.id;
                          return (
                            <div
                              key={m.id}
                              className={cn(
                                "flex flex-col",
                                mine ? "items-end" : "items-start"
                              )}
                            >
                              <div
                                className={cn(
                                  "max-w-[80%] px-3 py-1.5 rounded-2xl text-xs",
                                  mine
                                    ? "nx-brand-gradient text-white rounded-br-sm"
                                    : "bg-white/8 text-foreground rounded-bl-sm"
                                )}
                              >
                                {m.body}
                              </div>
                              <div className="text-[9px] text-muted-foreground mt-0.5 px-1">
                                {mine ? "You" : (m.sender?.name || "Support")} · {fmtTime(m.createdAt)}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <div className="p-2.5 border-t border-white/8 flex items-center gap-2">
                      <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleSend();
                          }
                        }}
                        placeholder="Type a message…"
                        className="h-9 text-xs"
                        disabled={sending}
                      />
                      <Button
                        size="sm"
                        className="h-9 px-2.5 nx-brand-gradient text-white"
                        onClick={handleSend}
                        disabled={sending || !input.trim()}
                      >
                        {sending ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* toggle button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setOpen((v) => !v)}
          className="size-14 rounded-full nx-brand-gradient text-white grid place-items-center nx-glow shadow-xl"
          aria-label="Toggle support chat"
        >
          {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
        </motion.button>
      </div>
    </>
  );
}

function fmtTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default SupportChatWidget;
