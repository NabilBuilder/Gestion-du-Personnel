import React from "react";
import { ShieldCheck, LockKeyhole } from "lucide-react";
import { FlootLoginButton } from "../components/FlootLoginButton";
import { PasswordLoginForm } from "../components/PasswordLoginForm";
import styles from "./login.module.css";

export default function LoginPage() {
  return <main className={styles.page}>
    <div className={styles.loginCard}>