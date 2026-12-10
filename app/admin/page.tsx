import {ShieldCheck, Users, BarChart3, BookOpen, Ban, Settings, Send, Database, Bell, Wrench, FileSpreadsheet, ClipboardList, Flame, MessageSquare, Activity, Layers} from "lucide-react";
const features=[
["Foydalanuvchilar","Ro‘yxat, qidiruv va profil",Users],["Statistika","Faollik va o‘sish ko‘rsatkichlari",BarChart3],
["Lug‘at boshqaruvi","So‘zlar va kategoriyalar",BookOpen],["Reyting","Kunlik faollik va leaderboard",Flame],
["Bloklash","Hisoblarni cheklash",Ban],["Sayt sozlamalari","Til, tema va konfiguratsiya",Settings],
["Broadcast","Ommaviy xabar yuborish",Send],["Import / Export","CSV va JSON lug‘atlari",FileSpreadsheet],
["Metodlar","30 metodni boshqarish",Layers],["Daily Goals","Kunlik maqsadlarni sozlash",Activity],
["Streak Control","Ketma-ket kunlar statistikasi",Flame],["Feedback","Fikr va takliflar",MessageSquare],
["Audit Logs","Admin amallari tarixi",ClipboardList],["Backup","Zaxiralash va tiklash",Database],
["Notifications","Bildirishnomalarni boshqarish",Bell],["Maintenance","Texnik rejim",Wrench]
] as const;
export default function Admin(){return <main className="app-shell"><header className="topbar"><div className="brand">XUMO<span>VOCAB</span><div className="muted">ADMIN CONTROL CENTER</div></div><a className="pill" href="/">← Saytga qaytish</a></header><section className="panel"><div className="eyebrow"><ShieldCheck size={14} style={{display:"inline"}}/> ADMIN PANEL</div><h1>Platforma boshqaruvi</h1><p className="muted">16 ta boshqaruv bo‘limi. Ushbu panel parol (ADMIN_PASSWORD) bilan himoyalangan; real amallar uchun database ulanishini sozlang.</p><div className="grid">{features.map(([name,desc,Icon])=><div className="method" key={name}><Icon size={20} color="#b9a7ff"/><b>{name}</b><p>{desc}</p></div>)}</div></section></main>}
