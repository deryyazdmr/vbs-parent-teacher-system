import Link from "next/link";
import styles from "../styles/home.module.css";
import { LucideIcon } from "lucide-react";

type RoleCardProps = {
  title: string;
  description: string;
  href: string;
  colorClass: "teacherGradient" | "parentGreen";
  Icon: LucideIcon;
};

export default function RoleCard({
  title,
  description,
  href,
  colorClass,
  Icon,
}: RoleCardProps) {
  return (
    <Link href={href} className={styles.card}>
      <div className={`${styles.cardTop} ${styles[colorClass]}`}>
        <Icon size={62} strokeWidth={2.1} />
      </div>

      <div className={styles.cardBottom}>
        <h2 className={styles.cardTitle}>{title}</h2>
        <p className={styles.cardText}>{description}</p>
      </div>
    </Link>
  );
}