import { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

export default function Layout({ user, role, title, onLogout, children }) {
  const [menuOuvert, setMenuOuvert] = useState(false);

  return (
    <div className="app-layout flex flex-col md:flex-row min-h-screen bg-[#F4F6F8]">
      <Sidebar
        role={role}
        user={user}
        onLogout={onLogout}
        menuOuvert={menuOuvert}
        onFermer={() => setMenuOuvert(false)}
      />

      <div className="app-main flex-1 flex flex-col min-w-0">
        <Navbar
          title={title}
          user={user}
          role={role}
          onToggleMenu={() => setMenuOuvert((ancien) => !ancien)}
        />
        <main className="app-content flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
