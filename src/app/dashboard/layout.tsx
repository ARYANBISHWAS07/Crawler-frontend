"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  LayoutDashboard,
  FolderOpen,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";

const navItems = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    description: "Command center",
  },
  {
    href: "/dashboard/collections",
    label: "Collections",
    icon: FolderOpen,
    description: "Learning workspaces",
  },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: Settings,
    description: "Profile & preferences",
  },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, fetchUser } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token && !user) {
      fetchUser();
    }
  }, [fetchUser, user]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_20%_0%,rgba(6,182,212,0.14),transparent_35%),radial-gradient(circle_at_100%_20%,rgba(16,185,129,0.08),transparent_30%),#050913]">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-72 border-r border-cyan-500/20 bg-dark-900/90 backdrop-blur-xl transform transition-transform duration-300",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="h-full flex flex-col">
          <div className="h-20 flex items-center justify-between px-5 border-b border-dark-700/60">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-white font-semibold leading-tight">Crawler OS</p>
                <p className="text-xs text-cyan-200/80">Learning cockpit</p>
              </div>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-2 rounded-lg hover:bg-white/10 text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {navItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl px-3 py-3 transition-all",
                    isActive
                      ? "bg-gradient-to-r from-cyan-500/20 to-emerald-500/10 text-white border border-cyan-500/30"
                      : "text-gray-300 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <div
                    className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center transition-colors",
                      isActive ? "bg-cyan-500/20" : "bg-dark-700/60 group-hover:bg-dark-700"
                    )}
                  >
                    <item.icon className={cn("w-5 h-5", isActive ? "text-cyan-300" : "text-gray-400 group-hover:text-white")} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-gray-500 truncate">{item.description}</p>
                  </div>
                  {isActive && <ChevronRight className="w-4 h-4 text-cyan-300" />}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-dark-700/60">
            <div className="rounded-xl border border-dark-600 bg-dark-800/60 p-3 mb-3">
              <p className="text-sm font-medium text-white truncate">{user?.username || "User"}</p>
              <p className="text-xs text-gray-400 truncate">{user?.email || "Not logged in"}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-red-300 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm">Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-72 min-h-screen">
        <header className="sticky top-0 z-30 border-b border-cyan-500/10 bg-dark-900/70 backdrop-blur-xl">
          <div className="h-16 px-4 sm:px-6 flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-white/10 text-gray-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden lg:block text-xs text-cyan-200/80 tracking-wide uppercase">
              Personalized learning workspace
            </div>
            <div className="text-sm text-gray-300">{new Date().toLocaleDateString()}</div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">
          <div className="max-w-[1600px] mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
