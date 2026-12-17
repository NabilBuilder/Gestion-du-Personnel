import React, { useEffect, useMemo, useState } from "react";
import { Search, Plus, LayoutDashboard, Users, FolderOpen, ShieldCheck, Sparkles, Bell, Settings, ChevronDown, MoreHorizontal, FileText, CheckCircle2, AlertCircle, ArrowUpRight, ScanLine, X, Menu, Building2, RefreshCw } from "lucide-react";
import superjson from "superjson";
import { PDFDocument } from "pdf-lib";
import { Button } from "../components/Button";
import { Input } from "../components/Input";
import { Badge } from "../components/Badge";
import { ConnectGoogleButton } from "../components/ConnectGoogleButton";
import styles from "./_index.module.css";

type Candidate = { id: string | number; fullName: string; cin: string; siteId: string | number; siteName: string; clientName: string; department: string; status: string; createdAt: string | Date; };
type Site = { id: string | number; name: string; clientName: string; city: string; department: string; };
type CandidateDocument = { id: string | number; documentType: string; originalName: string; mimeType: string; fileSize: string | number | null; status: string; uploadedAt: string | Date };
type StaffAccount = { id: number; displayName: string; email: string; isActive: boolean; siteName: string; clientName: string };
type DeletionRequest = { id: string | number; candidateId: string | number; reason: string | null; fullName: string; cin: string; siteName: string; requesterName: string; createdAt: string | Date };
type ArchivedCandidate = { id: string | number; fullName: string; cin: string; siteName: string; requestId: string | number; purgeAfter: string | Date };
type DepartmentDocumentSetting = { id: string | number; department: string; documentType: string; quantity: number; required: boolean; conditionKey: string | null; active: boolean; sortOrder: number };
const statusVariant: Record<string, "primary" | "warning" | "success" | "destructive" | "secondary"> = { Nouveau: "primary", Incomplet: "warning", Complet: "secondary", Validé: "success", Refusé: "destructive" };
const parse = <T,>(value: string): T => superjson.parse<T>(value);
const formatDate = (value: string | Date) => new Date(value).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });

export default function DashboardPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [documents, setDocuments] = useState<CandidateDocument[]>([]);
  const [documentSettings, setDocumentSettings] = useState<DepartmentDocumentSetting[]>([]);
  const [settingsDepartment, setSettingsDepartment] = useState("Gardiennage");
  const [newDocumentType, setNewDocumentType] = useState("");
  const [newDocumentQuantity, setNewDocumentQuantity] = useState("1");
  const [newDocumentRequired, setNewDocumentRequired] = useState(true);
  const [newDocumentCondition, setNewDocumentCondition] = useState("");
  const [documentTypeDraft, setDocumentTypeDraft] = useState("");
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([]);
  const [archivedCandidates, setArchivedCandidates] = useState<ArchivedCandidate[]>([]);
  const [statusDraft, setStatusDraft] = useState("Nouveau");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Tous les dossiers");
  const [departmentFilter, setDepartmentFilter] = useState("Tous");
  const [section, setSection] = useState("Vue d'ensemble");
  const [activeDepartment, setActiveDepartment] = useState<"Gardiennage" | "Nettoyage" | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showSite, setShowSite] = useState(false);
  const [showStaff, setShowStaff] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [driveEmail, setDriveEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newCin, setNewCin] = useState("");
  const [newSite, setNewSite] = useState("");
  const [newDepartment, setNewDepartment] = useState<"Gardiennage" | "Nettoyage">(activeDepartment || "Gardiennage");
  const [clientName, setClientName] = useState("");
  const [siteName, setSiteName] = useState("");
  const [siteCity, setSiteCity] = useState("Casablanca");
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffSite, setStaffSite] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [stagedScans, setStagedScans] = useState<{file: File; preview: string; rotation: number}[]>([]);
  const activeDocumentSettings = useMemo(() => documentSettings.filter(item => item.active), [documentSettings]);
  const requiredDocuments = useMemo(() => activeDocumentSettings.filter(item => item.required && !item.conditionKey).map(item => item.documentType), [activeDocumentSettings]);
  const receivedTypes = useMemo(() => new Set(documents.map(doc => doc.documentType)), [documents]);
  const missingDocuments = useMemo(() => requiredDocuments.filter(type => !receivedTypes.has(type)), [requiredDocuments, receivedTypes]);
  const completion = requiredDocuments.length ? Math.round(((requiredDocuments.length - missingDocuments.length) / requiredDocuments.length) * 100) : 0;

  const loadData = async () => {
    setLoading(true); setError("");
    try {
      const [candidateRes, siteRes, driveRes] = await Promise.all([fetch("/_api/candidates", { credentials: "include" }), fetch("/_api/sites", { credentials: "include" }), fetch("/_api/drive_status", { credentials: "include" })]);
      if (!candidateRes.ok || !siteRes.ok) throw new Error("Impossible de charger les données. Vérifiez votre connexion.");
      const candidateData = parse<{ candidates: Candidate[] }>(await candidateRes.text());
      const siteData = parse<{ sites: Site[] }>(await siteRes.text());
      if (driveRes.ok) { const driveData = parse<{email:string}>(await driveRes.text()); setDriveEmail(driveData.email || ""); }
      setCandidates(candidateData.candidates || []); setSites(siteData.sites || []);
      if (!newSite && siteData.sites?.length) { const firstForDepartment = siteData.sites.find(site => site.department === newDepartment); if (firstForDepartment) setNewSite(String(firstForDepartment.id)); }
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur de chargement."); }
    finally { setLoading(false); }
  };
  useEffect(() => { void loadData(); }, []);

  const loadStaff = async () => {
    try { const res = await fetch("/_api/staff", { credentials: "include" }); const data = parse<{staff: StaffAccount[]; message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Chargement impossible."); setStaff(data.staff || []); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
  };
  const loadDeletionRequests = async () => {
    try { const res = await fetch("/_api/deletion_requests", { credentials: "include" }); const data = parse<{requests: DeletionRequest[]; message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Chargement impossible."); setDeletionRequests(data.requests || []); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
  };
  const loadArchivedCandidates = async () => {
    try { const res = await fetch("/_api/archived_candidates", { credentials: "include" }); const data = parse<{candidates: ArchivedCandidate[]; message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Chargement impossible."); setArchivedCandidates(data.candidates || []); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
  };
  const loadDocumentSettings = async (department: string) => {
    try { const res = await fetch(`/_api/department_documents?department=${encodeURIComponent(department)}`, { credentials: "include" }); const data = parse<{documents: DepartmentDocumentSetting[]; message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Chargement des paramètres impossible."); setDocumentSettings(data.documents || []); const first = (data.documents || []).find(item => item.active); setDocumentTypeDraft(first?.documentType || ""); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur de chargement des documents."); }
  };
  const saveDocumentSetting = async () => {
    if (!newDocumentType.trim()) return;
    setBusy(true); setError("");
    try { const res = await fetch("/_api/department_documents", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ department: settingsDepartment, documentType: newDocumentType, quantity: Number(newDocumentQuantity), required: newDocumentRequired, conditionKey: newDocumentCondition.trim() || null }) }); const data = parse<{message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Enregistrement impossible."); setNewDocumentType(""); setNewDocumentQuantity("1"); setNewDocumentRequired(true); setNewDocumentCondition(""); await loadDocumentSettings(settingsDepartment); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };
  const removeDocumentSetting = async (item: DepartmentDocumentSetting) => {
    if (!window.confirm(`Retirer « ${item.documentType} » de la liste active de ${item.department} ? Les anciens fichiers seront conservés.`)) return;
    setBusy(true); setError("");
    try { const res = await fetch("/_api/department_documents", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ department: item.department, documentType: item.documentType, quantity: item.quantity, required: item.required, conditionKey: item.conditionKey, action: "remove" }) }); const data = parse<{message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Retrait impossible."); await loadDocumentSettings(settingsDepartment); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };
  const restoreDocumentSetting = async (item: DepartmentDocumentSetting) => {
    setBusy(true); setError("");
    try {
      const res = await fetch("/_api/department_documents", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ department: item.department, documentType: item.documentType, quantity: item.quantity, required: item.required, conditionKey: item.conditionKey, active: true }) });
      const data = parse<{message?:string}>(await res.text());
      if (!res.ok) throw new Error(data.message || "Réactivation impossible.");
      await loadDocumentSettings(settingsDepartment);
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };
  const restoreCandidate = async (candidate: ArchivedCandidate) => {
    if (!window.confirm(`Restaurer le dossier de ${candidate.fullName} ?`)) return;
    setBusy(true); setError("");
    try { const res = await fetch("/_api/archived_candidate_restore", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ candidateId: String(candidate.id), requestId: String(candidate.requestId) }) }); const data = parse<{message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Restauration impossible."); setError(data.message || "Dossier restauré."); await loadArchivedCandidates(); await loadData(); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };
  const requestDeletion = async () => {
    if (!selectedCandidate || !window.confirm("Envoyer une demande de suppression à l'administrateur ? Le dossier ne sera pas supprimé immédiatement.")) return;
    setBusy(true); setError("");
    try { const res = await fetch("/_api/deletion_requests", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ candidateId: String(selectedCandidate.id), reason: "Demande du responsable du site" }) }); const data = parse<{message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Demande impossible."); setSelectedCandidate(null); setError(data.message || "Demande transmise."); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };
  const decideDeletion = async (requestId: string | number, decision: "approved" | "rejected") => {
    const prompt = decision === "approved" ? "Confirmer l'archivage du dossier pendant 30 jours ?" : "Refuser cette demande ?";
    if (!window.confirm(prompt)) return;
    setBusy(true); setError("");
    try { const res = await fetch("/_api/deletion_request_decision", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestId: String(requestId), decision }) }); const data = parse<{message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Traitement impossible."); setError(data.message || "Demande traitée."); await loadDeletionRequests(); await loadData(); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };
  const createStaff = async () => {
    setBusy(true); setError("");
    try {
      const res = await fetch("/_api/staff", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName: staffName, email: staffEmail, password: staffPassword, siteId: Number(staffSite) }) });
      const data = parse<{message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Création impossible.");
      setStaffName(""); setStaffEmail(""); setStaffPassword(""); await loadStaff(); await loadData();
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };
  const deactivateStaff = async (id: number) => {
    if (!window.confirm("Désactiver ce compte ? L'archive du site restera intacte.")) return;
    setBusy(true);
    try { const res = await fetch("/_api/staff_deactivate", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: id }) }); const data = parse<{message?:string}>(await res.text()); if (!res.ok) throw new Error(data.message || "Désactivation impossible."); await loadStaff(); }
    catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };

  const openCandidate = async (candidate: Candidate) => {
    setSelectedCandidate(candidate); setStatusDraft(candidate.status); setDocuments([]); setError("");
    await loadDocumentSettings(candidate.department);
    try {
      const res = await fetch(`/_api/candidate_documents?candidateId=${encodeURIComponent(String(candidate.id))}`, { credentials: "include" });
      const data = parse<{documents: CandidateDocument[]; message?: string}>(await res.text());
      if (!res.ok) throw new Error(data.message || "Chargement des documents impossible.");
      setDocuments(data.documents || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
  };
  const saveCandidateStatus = async () => {
    if (!selectedCandidate) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/_api/candidate_status", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ candidateId: String(selectedCandidate.id), status: statusDraft }) });
      const data = parse<{message?:string}>(await res.text());
      if (!res.ok) throw new Error(data.message || "Modification impossible.");
      setSelectedCandidate({ ...selectedCandidate, status: statusDraft }); await loadData();
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };
  const uploadDocument = async (files?: File[]) => {
    if (!files?.length || !selectedCandidate) return;
    setBusy(true); setError("");
    try {
      for (const file of files) {
        const form = new FormData(); form.append("candidateId", String(selectedCandidate.id)); form.append("documentType", documentTypeDraft); form.append("file", file);
        const res = await fetch("/_api/candidate_documents", { method: "POST", credentials: "include", body: form });
        const data = parse<{message?:string}>(await res.text());
        if (!res.ok) throw new Error(data.message || "Envoi impossible.");
      }
      setStagedScans(current => { current.forEach(item => URL.revokeObjectURL(item.preview)); return []; });
      await openCandidate(selectedCandidate);
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur d'envoi."); }
    finally { setBusy(false); }
  };
  const stageScanFiles = (files: File[]) => {
    const accepted = files.filter(file => (file.type.startsWith("image/") || file.type === "application/pdf") && file.size > 0 && file.size <= 15 * 1024 * 1024);
    if (accepted.length !== files.length) setError("Certains fichiers ont été ignorés : format non pris en charge ou taille supérieure à 15 Mo.");
    setStagedScans(current => [...current, ...accepted.map(file => ({file, preview: URL.createObjectURL(file), rotation: 0}))]);
  };
  const removeStagedScan = (index: number) => setStagedScans(current => { const next = [...current]; const [removed] = next.splice(index, 1); if (removed) URL.revokeObjectURL(removed.preview); return next; });
  const moveStagedScan = (index: number, direction: -1 | 1) => setStagedScans(current => { const target = index + direction; if (target < 0 || target >= current.length) return current; const next = [...current]; [next[index], next[target]] = [next[target], next[index]]; return next; });
  const rotateStagedScan = (index: number) => setStagedScans(current => current.map((item,i)=>i===index?{...item,rotation:(item.rotation+90)%360}:item));
  const makeScannedPdf = async () => {
    const output = await PDFDocument.create();
    for (const item of stagedScans) {
      const bytes = await item.file.arrayBuffer();
      if (item.file.type === "application/pdf") {
        const source = await PDFDocument.load(bytes);
        const copied = await output.copyPages(source, source.getPageIndices());
        copied.forEach(page => output.addPage(page));
      } else {
        const image = await createImageBitmap(item.file);
        const canvas = document.createElement("canvas"); const sideways=item.rotation%180!==0;
        canvas.width=sideways?image.height:image.width; canvas.height=sideways?image.width:image.height;
        const ctx=canvas.getContext("2d"); if(!ctx) throw new Error("Traitement d'image indisponible sur cet appareil.");
        ctx.translate(canvas.width/2,canvas.height/2); ctx.rotate(item.rotation*Math.PI/180); ctx.drawImage(image,-image.width/2,-image.height/2);
        const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("Impossible de préparer une page image.")),"image/jpeg",0.88));
        const jpg=await output.embedJpg(await blob.arrayBuffer()); const page=output.addPage([595.28,841.89]);
        const scale=Math.min(555/jpg.width,801/jpg.height); const width=jpg.width*scale,height=jpg.height*scale;
        page.drawImage(jpg,{x:(595.28-width)/2,y:(841.89-height)/2,width,height}); image.close();
      }
    }
    const pdfBytes=await output.save();
    if(pdfBytes.byteLength>15*1024*1024) throw new Error("Le PDF final dépasse 15 Mo. Réduisez le nombre de pages ou importez des images moins lourdes.");
    return new File([new Uint8Array(pdfBytes).buffer as ArrayBuffer],`Dossier_${selectedCandidate?.cin||"candidat"}_${documentTypeDraft.replace(/[^a-z0-9]+/gi,"_")}.pdf`,{type:"application/pdf"});
  };
  const sendScannedPdf = async () => { if(!selectedCandidate||!stagedScans.length)return; setBusy(true);setError("");try{const pdf=await makeScannedPdf();await uploadDocument([pdf]);}catch(e){setError(e instanceof Error?e.message:"Création du PDF impossible.");}finally{setBusy(false);}};

  const scopedCandidates = useMemo(() => candidates.filter(c => c.department === activeDepartment), [candidates, activeDepartment]);
  const scopedSites = useMemo(() => sites.filter(s => s.department === activeDepartment), [sites, activeDepartment]);
  const filtered = useMemo(() => scopedCandidates.filter(c => (filter === "Tous les dossiers" || c.status === filter) && `${c.fullName} ${c.cin} ${c.siteName} ${c.clientName}`.toLowerCase().includes(query.toLowerCase())), [scopedCandidates, filter, query]);
  const counts = [
    { label: "Total des candidats", value: scopedCandidates.length.toString(), note: "Dossiers archivés", icon: Users, tone: "blue" },
    { label: "Dossiers incomplets", value: scopedCandidates.filter(c => c.status === "Incomplet").length.toString(), note: "À compléter", icon: AlertCircle, tone: "amber" },
    { label: "Dossiers complets", value: scopedCandidates.filter(c => c.status === "Complet").length.toString(), note: "Prêts à vérifier", icon: FileText, tone: "slate" },
    { label: "Dossiers validés", value: scopedCandidates.filter(c => c.status === "Validé").length.toString(), note: "Confirmés", icon: CheckCircle2, tone: "green" },
  ];
  const addCandidate = async () => {
    if (!newName.trim() || !newCin.trim() || !newSite) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/_api/candidates", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fullName: newName, cin: newCin, siteId: Number(newSite), department: newDepartment }) });
      const data = parse<{ message?: string }>(await res.text());
      if (!res.ok) throw new Error(data.message || "Création impossible.");
      setNewName(""); setNewCin(""); setShowAdd(false); setFilter("Tous les dossiers"); setQuery(""); await loadData();
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };
  const addSite = async () => {
    if (!clientName.trim() || !siteName.trim()) return;
    setBusy(true); setError("");
    try {
      const res = await fetch("/_api/sites", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientName, siteName, city: siteCity, department: newDepartment }) });
      const data = parse<{ message?: string }>(await res.text());
      if (!res.ok) throw new Error(data.message || "Création du site impossible.");
      setClientName(""); setSiteName(""); setShowSite(false); await loadData();
    } catch (e) { setError(e instanceof Error ? e.message : "Erreur."); }
    finally { setBusy(false); }
  };

  if (!activeDepartment) return <main className={styles.departmentStart}><div className={styles.departmentStartInner}><span className={styles.eyebrow}>GESTION DES DOSSIERS</span><h1>Choisissez votre espace de travail</h1><p>Les dossiers, documents et listes restent séparés entre les deux activités.</p><div className={styles.departmentChoices}><button className={styles.departmentChoiceGuard} onClick={() => {setActiveDepartment("Gardiennage");setNewDepartment("Gardiennage");setSettingsDepartment("Gardiennage");}}><img src="/_cdn/static/0307e8ff-b5c5-420f-95f0-301ee16665fb-gardnet-gardiennage.ico" alt="Logo Gardnet Services Gardiennage"/><strong>Gardiennage</strong><small>Scanner et constituer les dossiers des agents de sécurité</small><span>Ouvrir l'espace <ArrowUpRight size={16}/></span></button><button className={styles.departmentChoiceClean} onClick={() => {setActiveDepartment("Nettoyage");setNewDepartment("Nettoyage");setSettingsDepartment("Nettoyage");}}><img src="/_cdn/static/20f0f59d-b044-4635-a178-fe39c0b84779-gardnet-nettoyage.ico" alt="Logo Gardnet Services Nettoyage"/><strong>Nettoyage</strong><small>Scanner et constituer les dossiers des agents de nettoyage</small><span>Ouvrir l'espace <ArrowUpRight size={16}/></span></button></div></div></main>;

  return <div className={styles.appShell}><link rel="manifest" href="/manifest.json"/><meta name="theme-color" content="#183b63"/>
    <aside className={`${styles.sidebar} ${mobileNav ? styles.sidebarOpen : ""}`}>
      <div className={styles.brand}><img className={styles.brandLogo} src={activeDepartment === "Gardiennage" ? "/_cdn/static/0307e8ff-b5c5-420f-95f0-301ee16665fb-gardnet-gardiennage.ico" : "/_cdn/static/20f0f59d-b044-4635-a178-fe39c0b84779-gardnet-nettoyage.ico"} alt="Gardnet Services"/><div><strong>GARDNET SERVICES</strong><span>{activeDepartment === "Gardiennage" ? "GARDIENNAGE" : "NETTOYAGE"}</span></div><button className={styles.closeNav} onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <div className={styles.workspaceLabel}>{activeDepartment === "Gardiennage" ? "ESPACE GARDIENNAGE" : "ESPACE NETTOYAGE"}</div>
      <nav className={styles.nav}>
        {[{label:"Vue d'ensemble", icon:LayoutDashboard},{label:"Candidats",icon:Users},{label:"Employés",icon:FolderOpen},{label:"Sites de travail",icon:ShieldCheck},{label:"Demandes de suppression",icon:AlertCircle},{label:"Archives temporaires",icon:FolderOpen}].map(item => <button key={item.label} onClick={() => {setSection(item.label);setMobileNav(false);if(item.label==="Demandes de suppression")void loadDeletionRequests();if(item.label==="Archives temporaires")void loadArchivedCandidates();}} className={`${styles.navItem} ${section===item.label?styles.navActive:""}`}><item.icon size={18}/><span>{item.label}</span>{item.label==="Candidats" && <small>{candidates.length}</small>}</button>)}
      </nav>
      <div className={styles.sideBottom}>
        <div className={styles.storageCard}><div className={styles.storageIcon}><FolderOpen size={17}/></div><div className={styles.storageText}><strong>Google Drive</strong><span>{driveEmail || "Non connecté"}</span></div><span className={styles.storageDot}/></div>
        <ConnectGoogleButton feature="driveFile" onConnected={setDriveEmail}>Connecter Google Drive</ConnectGoogleButton>
        <button className={styles.navItem} onClick={() => {setSection("Paramètres");void loadDocumentSettings(settingsDepartment);}}><Settings size={18}/><span>Paramètres</span></button>
        <div className={styles.profile}><div className={styles.profileAvatar}>AD</div><div><strong>Administrateur</strong><span>Accès principal</span></div><MoreHorizontal size={18}/></div>
      </div>
    </aside>
    {mobileNav && <button className={styles.scrim} onClick={() => setMobileNav(false)} aria-label="Fermer le menu"/>}
    <main className={styles.main}>
      <header className={styles.topbar}><button className={styles.menuButton} onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className={styles.breadcrumb}>{activeDepartment} <span>/</span> <b>{section}</b></div><div className={styles.topActions}><button className={styles.switchDepartment} onClick={() => {setActiveDepartment(null);setSection("Vue d'ensemble");setSelectedCandidate(null);}}>Changer d'espace</button><div className={styles.today}>{new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div><div className={styles.notificationWrap}><button className={styles.iconButton} onClick={() => setShowNotifications(!showNotifications)} aria-label="Notifications"><Bell size={19}/></button>{showNotifications && <div className={styles.notificationPanel}><strong>Notifications</strong><p><span className={styles.noticeDotAmber}/><span><b>Aucune alerte urgente</b><small>Les nouvelles alertes apparaîtront ici.</small></span></p></div>}</div><div className={styles.topAvatar}>AD</div></div></header>
      <div className={styles.content}>
        <div className={styles.pageHeading}><div><div className={styles.eyebrow}>{activeDepartment === "Gardiennage" ? "ARCHIVE GARDIENNAGE" : "ARCHIVE NETTOYAGE"}</div><h1>{section === "Vue d'ensemble" ? "Dossiers des candidats" : section}</h1><p>Scannez les documents, constituez les dossiers et envoyez-les vers l'archive de ce domaine.</p></div><div className={styles.headingActions}><Button variant="outline" onClick={() => setShowSite(true)}><Building2 size={16}/> Nouveau site</Button><Button onClick={() => setShowAdd(true)} disabled={!scopedSites.length}><Plus size={17}/> Nouveau candidat</Button></div></div>
        {error && <div className={styles.modalHint}><AlertCircle size={15}/>{error}</div>}
        {section === "Paramètres" ? <section className={styles.panel}><div className={styles.panelHeader}><div><h2>Gestion indépendante des documents</h2><p>Chaque département possède sa propre liste. Retirer un document ne supprime jamais les anciens fichiers.</p></div><Button variant="ghost" size="sm" onClick={() => void loadDocumentSettings(settingsDepartment)}><RefreshCw size={14}/> Actualiser</Button></div><div className={styles.departmentLock}>Espace actif : <b>{activeDepartment}</b></div><div className={styles.documentList}>{documentSettings.map(item=><div key={item.id} className={styles.documentRow}><FileText size={17}/><span><b>{item.documentType}</b><small>{item.quantity} exemplaire(s) · {item.required?"Obligatoire":"Facultatif"}{item.conditionKey?` · ${item.conditionKey}`:""}</small></span>{item.active?<Badge variant="success">Actif</Badge>:<Badge variant="secondary">Désactivé</Badge>}{item.active?<Button size="sm" variant="outline" disabled={busy} onClick={()=>void removeDocumentSetting(item)}>Retirer</Button>:<Button size="sm" disabled={busy} onClick={()=>void restoreDocumentSetting(item)}>Réactiver</Button>}</div>)}</div>{documentSettings.length===0&&<div className={styles.empty}><FileText size={22}/><b>Aucune liste configurée pour ce département</b><span>Ajoutez les documents propres à {settingsDepartment}.</span></div>}<div className={styles.documentHeader}><b>Ajouter un document</b></div><label>Nom du document<Input value={newDocumentType} onChange={e=>setNewDocumentType(e.target.value)} placeholder="Ex. Attestation de travail"/></label><label>Nombre d'exemplaires<Input type="number" value={newDocumentQuantity} onChange={e=>setNewDocumentQuantity(e.target.value)} /></label><label>Condition éventuelle<Input value={newDocumentCondition} onChange={e=>setNewDocumentCondition(e.target.value)} placeholder="Laisser vide si toujours demandé"/></label><label><input type="checkbox" checked={newDocumentRequired} onChange={e=>setNewDocumentRequired(e.target.checked)}/> Document obligatoire</label><div className={styles.modalActions}><Button disabled={busy||!newDocumentType.trim()||Number(newDocumentQuantity)<1} onClick={()=>void saveDocumentSetting()}><Plus size={16}/> Ajouter à {settingsDepartment}</Button></div></section> : section === "Demandes de suppression" ? <section className={styles.panel}><div className={styles.panelHeader}><div><h2>Demandes en attente</h2><p>Les dossiers approuvés sont archivés pendant 30 jours avant toute purge éventuelle.</p></div><Button variant="ghost" size="sm" onClick={() => void loadDeletionRequests()}><RefreshCw size={14}/> Actualiser</Button></div>{deletionRequests.length===0?<div className={styles.empty}><CheckCircle2 size={22}/><b>Aucune demande en attente</b></div>:<div className={styles.documentList}>{deletionRequests.map(req=><div key={req.id} className={styles.documentRow}><AlertCircle size={17}/><span><b>{req.fullName} · {req.cin}</b><small>{req.siteName} · Demandé par {req.requesterName} · {formatDate(req.createdAt)}{req.reason?` · ${req.reason}`:""}</small></span><Button size="sm" variant="outline" disabled={busy} onClick={() => void decideDeletion(req.id,"rejected")}>Refuser</Button><Button size="sm" disabled={busy} onClick={() => void decideDeletion(req.id,"approved")}>Approuver</Button></div>)}</div>}</section> : section === "Archives temporaires" ? <section className={styles.panel}><div className={styles.panelHeader}><div><h2>Archives temporaires</h2><p>Restaurez un dossier avant la fin du délai de conservation de 30 jours.</p></div><Button variant="ghost" size="sm" onClick={() => void loadArchivedCandidates()}><RefreshCw size={14}/> Actualiser</Button></div>{archivedCandidates.length===0?<div className={styles.empty}><FolderOpen size={22}/><b>Aucun dossier archivé temporairement</b></div>:<div className={styles.documentList}>{archivedCandidates.map(candidate=><div key={candidate.id} className={styles.documentRow}><FolderOpen size={17}/><span><b>{candidate.fullName} · {candidate.cin}</b><small>{candidate.siteName} · Conservation jusqu'au {formatDate(candidate.purgeAfter)}</small></span><Button size="sm" disabled={busy} onClick={() => void restoreCandidate(candidate)}>Restaurer</Button></div>)}</div>}</section> : <><section className={styles.statsGrid}>{counts.map((item, i) => <button key={item.label} className={styles.statCard} onClick={() => {setFilter(["Tous les dossiers","Incomplet","Complet","Validé"][i]);setSection("Candidats");}}><div className={styles.statTop}><span>{item.label}</span><span className={`${styles.statIcon} ${styles[item.tone]}`}><item.icon size={18}/></span></div><div className={styles.statValue}>{item.value}</div><div className={styles.statNote}>{item.note}<ArrowUpRight size={13}/></div></button>)}</section>
        <section className={styles.quickRow}><div className={styles.quickIntro}><Sparkles size={17}/><span>Accès rapide</span></div><button onClick={() => setShowAdd(true)} disabled={!sites.length}><span className={styles.quickIcon}><Plus size={17}/></span><span><b>Ajouter un candidat</b><small>Créer un nouveau dossier</small></span><ArrowUpRight size={16}/></button><button onClick={() => setShowAdd(true)} disabled={!scopedSites.length}><span className={styles.quickIcon}><ScanLine size={17}/></span><span><b>Nouveau dossier à scanner</b><small>Créer le candidat puis capturer ses pièces</small></span><ArrowUpRight size={16}/></button><button onClick={() => setSection("Archives")}><span className={styles.quickIcon}><FolderOpen size={17}/></span><span><b>Consulter les archives</b><small>Parcourir les dossiers</small></span><ArrowUpRight size={16}/></button></section>
        <section className={styles.panel}><div className={styles.panelHeader}><div><h2>{departmentFilter==="Tous"?"Dossiers récents":`Dossiers ${departmentFilter}`}</h2><p>Les archives des deux départements restent séparées.</p></div><div className={styles.headingActions}><Button variant="ghost" size="sm" onClick={() => void loadData()}><RefreshCw size={14}/> Actualiser</Button></div></div>
          <div className={styles.filters}><div className={styles.searchBox}><Search size={17}/><Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher un nom, CIN ou site..." aria-label="Rechercher un dossier"/></div><div className={styles.filterSelect}><select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filtrer par statut"><option>Tous les dossiers</option><option>Nouveau</option><option>Incomplet</option><option>Complet</option><option>Validé</option><option>Refusé</option></select><ChevronDown size={15}/></div></div>
          <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>CANDIDAT</th><th>CIN</th><th>CLIENT / SITE</th><th>STATUT</th><th>DATE D'AJOUT</th><th></th></tr></thead><tbody>{filtered.map(c => {const initials=c.fullName.split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();return <tr key={c.id}><td><div className={styles.personCell}><div className={styles.personAvatar}>{initials}</div><div><button className={styles.candidateLink} onClick={() => void openCandidate(c)}>{c.fullName}</button><small>{c.department==="Nettoyage"?"Agent de nettoyage":"Agent de sécurité"}</small></div></div></td><td className={styles.cin}>{c.cin}</td><td>{c.clientName} · {c.siteName}</td><td><Badge variant={statusVariant[c.status] || "secondary"}>{c.status}</Badge></td><td className={styles.dateCell}>{formatDate(c.createdAt)}</td><td><button className={styles.moreButton} aria-label={`Options ${c.fullName}`} onClick={() => void openCandidate(c)}><MoreHorizontal size={18}/></button></td></tr>;})}</tbody></table>{loading ? <div className={styles.empty}><RefreshCw size={20}/><b>Chargement des dossiers…</b></div> : filtered.length===0 && <div className={styles.empty}><Search size={22}/><b>Aucun dossier trouvé</b><span>{candidates.length===0?"Commencez par créer un site de travail, puis ajoutez un candidat.":"Modifiez votre recherche ou votre filtre."}</span></div>}</div>
          <div className={styles.tableFooter}><span>{filtered.length} dossier(s) affiché(s)</span><button onClick={() => {setFilter("Tous les dossiers");setQuery("");}}>Réinitialiser les filtres</button></div>
        </section></>}
        <footer className={styles.footer}><span>© 2026 Gestion du Personnel</span><span><span className={styles.syncDot}/>{sites.length} site(s) · {driveEmail ? "Google Drive connecté" : "Drive non connecté"}</span></footer>
      </div>
    </main>
    {showAdd && <div className={styles.modalBackdrop} onMouseDown={e => {if(e.target===e.currentTarget)setShowAdd(false);}}><div className={styles.modal}><div className={styles.modalHead}><div><span className={styles.eyebrow}>NOUVEAU DOSSIER</span><h2>Ajouter un candidat</h2><p>Le dossier sera enregistré dans l'archive du département et du site sélectionnés.</p></div><button onClick={() => setShowAdd(false)}><X size={19}/></button></div><label>Nom et prénom<Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Ex. Mohammed Alami"/></label><label>Numéro CIN<Input value={newCin} onChange={e => setNewCin(e.target.value.toUpperCase())} placeholder="Ex. BK123456"/></label><div className={styles.departmentLock}>Département : <b>{activeDepartment}</b></div><label>Site de travail<select value={newSite} onChange={e => setNewSite(e.target.value)}><option value="">Choisir un site {newDepartment}</option>{scopedSites.map(s=><option key={s.id} value={String(s.id)}>{s.clientName} · {s.name}</option>)}</select></label><div className={styles.modalHint}><AlertCircle size={15}/> Un CIN déjà enregistré sera refusé afin d'éviter les doublons. Seuls les sites du département choisi sont proposés.</div><div className={styles.modalActions}><Button variant="outline" onClick={() => setShowAdd(false)}>Annuler</Button><Button onClick={() => void addCandidate()} disabled={busy || !newName.trim() || !newCin.trim() || !newSite}>{busy?"Enregistrement…":<><Plus size={16}/> Créer le dossier</>}</Button></div></div></div>}
    {showSite && <div className={styles.modalBackdrop} onMouseDown={e => {if(e.target===e.currentTarget)setShowSite(false);}}><div className={styles.modal}><div className={styles.modalHead}><div><span className={styles.eyebrow}>ARCHITECTURE DES ARCHIVES</span><h2>Créer un site de travail</h2><p>Chaque site conserve son archive, même lorsque son responsable change.</p></div><button onClick={() => setShowSite(false)}><X size={19}/></button></div><label>Nom du client<Input value={clientName} onChange={e => setClientName(e.target.value)} placeholder="Ex. Groupe hôtelier"/></label><label>Nom du site<Input value={siteName} onChange={e => setSiteName(e.target.value)} placeholder="Ex. Hôtel Kaan"/></label><label>Ville<Input value={siteCity} onChange={e => setSiteCity(e.target.value)} placeholder="Casablanca"/></label><div className={styles.departmentLock}>Département : <b>{activeDepartment}</b></div><div className={styles.modalActions}><Button variant="outline" onClick={() => setShowSite(false)}>Annuler</Button><Button onClick={() => void addSite()} disabled={busy || !clientName.trim() || !siteName.trim()}>{busy?"Enregistrement…":<><Plus size={16}/> Créer le site</>}</Button></div></div></div>}
    {showStaff && <div className={styles.modalBackdrop} onMouseDown={e => {if(e.target===e.currentTarget)setShowStaff(false);}}><div className={styles.modal}><div className={styles.modalHead}><div><span className={styles.eyebrow}>GESTION DES ACCÈS</span><h2>Comptes des sites</h2><p>Le compte appartient au responsable ; l'archive reste attachée au site.</p></div><button onClick={() => setShowStaff(false)}><X size={19}/></button></div><div className={styles.documentList}>{staff.map(person=><div key={person.id} className={styles.documentRow}><Users size={17}/><span><b>{person.displayName}</b><small>{person.email} · {person.clientName} / {person.siteName}</small></span>{person.isActive?<Button size="sm" variant="outline" disabled={busy} onClick={() => void deactivateStaff(person.id)}>Désactiver</Button>:<Badge variant="secondary">Désactivé</Badge>}</div>)}</div><div className={styles.documentHeader}><b>Créer un accès responsable</b></div><label>Nom complet<Input value={staffName} onChange={e=>setStaffName(e.target.value)} placeholder="Nom du responsable"/></label><label>Email professionnel<Input value={staffEmail} onChange={e=>setStaffEmail(e.target.value)} placeholder="responsable@exemple.ma"/></label><label>Mot de passe temporaire<Input type="password" value={staffPassword} onChange={e=>setStaffPassword(e.target.value)} placeholder="10 caractères minimum"/></label><label>Site de travail<select value={staffSite} onChange={e=>setStaffSite(e.target.value)}><option value="">Choisir un site</option>{scopedSites.map(s=><option key={s.id} value={String(s.id)}>{s.clientName} · {s.name}</option>)}</select></label><div className={styles.modalActions}><Button variant="outline" onClick={()=>setShowStaff(false)}>Fermer</Button><Button onClick={()=>void createStaff()} disabled={busy||!staffName.trim()||!staffEmail.trim()||staffPassword.length<10||!staffSite}>{busy?"Création…":<><Plus size={16}/> Créer le compte</>}</Button></div></div></div>}
    {selectedCandidate && <div className={styles.modalBackdrop} onMouseDown={e => {if(e.target===e.currentTarget)setSelectedCandidate(null);}}><div className={styles.modal}><div className={styles.modalHead}><div><span className={styles.eyebrow}>DOSSIER {selectedCandidate.department.toUpperCase()}</span><h2>{selectedCandidate.fullName}</h2><p>{selectedCandidate.cin} · {selectedCandidate.clientName} · {selectedCandidate.siteName}</p></div><button onClick={() => setSelectedCandidate(null)}><X size={19}/></button></div><label>Statut du dossier<select value={statusDraft} onChange={e => setStatusDraft(e.target.value)}><option>Nouveau</option><option>Complet</option><option>Incomplet</option><option>Validé</option><option>Refusé</option></select></label><div className={styles.modalActions}><Button onClick={() => void saveCandidateStatus()} disabled={busy || statusDraft===selectedCandidate.status}>Enregistrer le statut</Button></div><div className={styles.completionPanel}><div className={styles.completionTitle}><b>Complétude du dossier</b><strong>{completion}%</strong></div><div className={styles.progressTrack}><span style={{width:`${completion}%`}}/></div><small>{requiredDocuments.length - missingDocuments.length} / {requiredDocuments.length} documents obligatoires reçus · Liste {selectedCandidate.department}</small><div className={styles.checklist}>{requiredDocuments.map(type=><div key={type} className={styles.checkItem}><span>{receivedTypes.has(type)?"✓":"○"}</span>{type}<Badge variant={receivedTypes.has(type)?"success":"warning"}>{receivedTypes.has(type)?"Reçue":"Manquante"}</Badge></div>)}</div>{activeDocumentSettings.some(item=>item.conditionKey)&&<><b>Documents conditionnels</b><div className={styles.checklist}>{activeDocumentSettings.filter(item=>item.conditionKey).map(item=><div key={item.id} className={styles.checkItem}><span>{receivedTypes.has(item.documentType)?"✓":"○"}</span><span>{item.documentType}<small>{item.conditionKey} · {item.quantity} ex.</small></span><Badge variant={receivedTypes.has(item.documentType)?"success":"secondary"}>{receivedTypes.has(item.documentType)?"Reçue":"Selon le cas"}</Badge></div>)}</div></>}</div><label>Type de document<select value={documentTypeDraft} onChange={e => setDocumentTypeDraft(e.target.value)}><option value="">Choisir un document</option>{activeDocumentSettings.map(item=><option key={item.id} value={item.documentType}>{item.documentType}{item.quantity>1?` (${item.quantity} ex.)`:""}{item.conditionKey?` — ${item.conditionKey}`:""}</option>)}</select></label>{activeDocumentSettings.length===0&&<div className={styles.modalHint}><AlertCircle size={15}/> Aucun document actif pour {selectedCandidate.department}. Ajoutez sa liste dans Paramètres.</div>}<div className={styles.documentHeader}><b>Documents du dossier</b><label className={styles.uploadLabel}><ScanLine size={15}/> Capturer / importer<input type="file" accept="application/pdf,image/*" capture="environment" multiple disabled={busy || !documentTypeDraft} onChange={e => {stageScanFiles(Array.from(e.target.files || []));e.currentTarget.value="";}}/></label></div>
      {stagedScans.length>0&&<div className={styles.scanReview}><div className={styles.scanReviewHead}><b>Pages à vérifier · {stagedScans.length}</b><small>Vérifiez l'ordre et retirez les pages inutiles avant l'envoi.</small></div><div className={styles.scanThumbs}>{stagedScans.map((item,index)=><div className={styles.scanThumb} key={item.preview}>{item.file.type.startsWith("image/")?<img src={item.preview} alt={item.file.name} style={{transform:`rotate(${item.rotation}deg)`}}/>:<div className={styles.scanPdf}><FileText size={24}/><span>PDF</span></div>}<span className={styles.scanThumbName}>{index+1}. {item.file.name}</span><div className={styles.scanThumbActions}><button type="button" onClick={()=>rotateStagedScan(index)} aria-label="Pivoter la page">↻</button><button type="button" disabled={index===0} onClick={()=>moveStagedScan(index,-1)} aria-label="Monter">↑</button><button type="button" disabled={index===stagedScans.length-1} onClick={()=>moveStagedScan(index,1)} aria-label="Descendre">↓</button><button type="button" onClick={()=>removeStagedScan(index)} aria-label="Retirer">×</button></div></div>)}</div><Button disabled={busy||!driveEmail||!documentTypeDraft} onClick={()=>void sendScannedPdf()}>{busy?"Préparation / envoi…":"Assembler en PDF et envoyer"}</Button>{!driveEmail&&<small>Connectez Google Drive pour envoyer les pages vérifiées.</small>}</div>}{!driveEmail && <div className={styles.modalHint}><AlertCircle size={15}/> Connectez le Google Drive de l'administrateur avant de téléverser des documents.</div>}{documents.length===0?<div className={styles.empty}><FileText size={22}/><b>Aucun document enregistré</b><span>Ajoutez un PDF ou une image pour commencer.</span></div>:<div className={styles.documentList}>{documents.map(doc=><div key={doc.id} className={styles.documentRow}><FileText size={17}/><span><b>{doc.originalName}</b><small>{doc.documentType} · {formatDate(doc.uploadedAt)}</small></span><a className={styles.downloadLink} href={`/_api/candidate_document_download?documentId=${encodeURIComponent(String(doc.id))}`}>Télécharger</a><Badge variant="success">{doc.status}</Badge></div>)}</div>}<div className={styles.modalActions}><Button variant="outline" onClick={() => void requestDeletion()} disabled={busy}>Demander la suppression</Button><Button variant="outline" onClick={() => setSelectedCandidate(null)}>Fermer</Button></div></div></div>}
  </div>;
}