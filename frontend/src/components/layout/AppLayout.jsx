import { useEffect, useState } from "react";
import Navbar from "./Navbar";

const AppLayout = ({ children }) => {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.body.className = dark ? "bg-slate-950 text-white" : "bg-orange-50 text-slate-950";
  }, [dark]);

  return (
    <div className="min-h-screen">
      <Navbar dark={dark} setDark={setDark} />
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
};

export default AppLayout;

