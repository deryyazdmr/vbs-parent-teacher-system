"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  ClipboardCheck,
  MessageCircle,
  Calendar,
  Settings
} from "lucide-react";

type ClassBottomNavProps = {
  classCode: string;
};

export default function ClassBottomNav({ classCode }: ClassBottomNavProps) {
  const pathname = usePathname();
  const decodedClassCode = decodeURIComponent(classCode);
  const classPath = `/teacher/classes/${encodeURIComponent(decodedClassCode)}`;

  const navItems = [
    { label: "Ana Sayfa", href: classPath, icon: Home, exact: true },
    { label: "Ödevler", href: `${classPath}/homeworks`, icon: ClipboardCheck },
    { label: "Mesajlar", href: `${classPath}/messages`, icon: MessageCircle },
    { label: "Takvim", href: `${classPath}/calendar`, icon: Calendar },
    { label: "Ayarlar", href: `${classPath}/settings`, icon: Settings },
  ];

  return (
    <nav className="teacher-bottom-nav">
      {navItems.map((item) => {
        const isActive = item.exact 
          ? pathname === item.href 
          : pathname.startsWith(item.href);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={isActive ? "active" : ""}
          >
            <Icon size={22} />
            <span>{item.label}</span>
            {isActive && <div className="active-dot"></div>}
          </Link>
        );
      })}
    </nav>
  );
}
