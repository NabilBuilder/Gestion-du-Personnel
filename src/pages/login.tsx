import React from "react";
import { ShieldCheck, LockKeyhole } from "lucide-react";
import { FlootLoginButton } from "../components/FlootLoginButton";
import { PasswordLoginForm } from "../components/PasswordLoginForm";
import styles from "./login.module.css";

export default function LoginPage() {
  return <main className={styles.page}>
    <div className={styles.loginCard}>
      <div className={styles.brand}><div className={styles.brandMark}><ShieldCheck size={24}/></div><div><b>GESTION</b><span>DU PERSONNEL</span></div></div>
      <div className={styles.intro}><span className={styles.eyebrow}>ESPACE SÉCURISÉ</span><h1>Bienvenue</h1><p>Connectez-vous pour accéder à vos dossiers et à vos archives.</p></div>
      <div className={styles.ownerLogin}><div className={styles.sectionTitle}>Administrateur principal</div><FlootLoginButton className={styles.googleButton}/><small>Connexion sécurisée avec votre compte Google associé à votre espace.</small></div>
      <div className={styles.separator}><span>OU</span></div>
      <div className={styles.sectionTitle}><LockKeyhole size={15}/> Accès responsable de site</div>
      <PasswordLoginForm className={styles.passwordForm}/>
      <p className={styles.help}>Votre accès est créé par l'administrateur. Si vous n'avez pas encore vos identifiants, contactez-le.</p>
    </div>
    <footer className={styles.footer}>© 2026 Gestion du Personnel · Accès privé</footer>
  </main>;
}