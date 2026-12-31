"use client";

import { useState } from "react";

import Sidebar from "@/components/layout/Sidebar";
import ChatWindow from "@/components/chat/ChatWindow";

export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [resetKey, setResetKey] = useState(0);

  const handleNewChat = () => {
    setResetKey((previous) => previous + 1);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-white">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewChat={handleNewChat}
      />

      <ChatWindow
        resetKey={resetKey}
        onMenuClick={() => setSidebarOpen(true)}
      />
    </div>
  );
}