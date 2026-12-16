"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  MessageSquare,
  User
} from "lucide-react";

export default function TeacherBottomNav() {
  const pathname = usePathname();

  const navItems = [
    { label: "Panel", href: "/teacher/dashboard", icon: LayoutDashboard },
    { label: "Sınıflar", href: "/teacher/classes", icon: Users },
    { label: "Yoklama", href: "/teacher/attendance", icon: CheckSquare },
    { label: "Mesajlar", href: "/teacher/messages", icon: MessageSquare },
    { label: "Profil", href: "/teacher/profile", icon: User },
  ];

  return (
    <nav className="teacher-bottom-nav">
      {navItems.map((item) => {
        const isActive = pathname.startsWith(item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={isActive ? "active" : ""}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <Icon size={20} />
              <span style={{ fontSize: '10px' }}>{item.label}</span>
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
