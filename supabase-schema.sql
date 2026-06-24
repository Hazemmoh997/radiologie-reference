-- شغّل هذا الكود كامل في Supabase: SQL Editor > New query > Run
-- Run this entire script in Supabase: SQL Editor > New query > Run

create extension if not exists pgcrypto;

create table if not exists cases (
  id uuid primary key default gen_random_uuid(),
  modality text not null check (modality in ('xray','mri','ct')),
  title_ar text not null default '',
  title_de text not null default '',
  rows jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table cases enable row level security;

-- القراءة مسموحة للجميع (الموقع عام)، الكتابة فقط من السيرفر عبر المفتاح السري
-- Public read access (the site is public), writes only happen server-side via the service role key
create policy "public read access" on cases
  for select using (true);

-- بيانات أولية تجريبية (احذفها لاحقاً من وضع التحرير إذا حبيت)
-- Seed data (you can delete these later from edit mode if you like)
insert into cases (modality, title_ar, title_de, sort_order, rows) values
('xray', 'الصدر الخلفي-الأمامي (Chest PA)', 'Thorax p.a.', 1,
 '[
   {"label":{"ar":"الاستطباب","de":"Indikation"}, "ar":"تقييم الرئتين والقلب والمنصف، الفحص الأساسي لأمراض الصدر", "de":"Beurteilung von Lunge, Herz und Mediastinum — Basisuntersuchung des Thorax"},
   {"label":{"ar":"الوضعية","de":"Positionierung"}, "ar":"وقوف، الصدر ملاصق لحامل الكاسيت، الذقن مرفوعة، الكتفان مدوّرتان للأمام لإزاحة لوحي الكتف خارج الرئتين", "de":"Patient steht, Thorax liegt an der Kassette an, Kinn angehoben, Schultern nach vorn rotiert, um die Skapulae aus dem Lungenfeld zu projizieren"},
   {"label":{"ar":"المعايير","de":"Parameter"}, "ar":"الشعاع المركزي عند T7، مسافة 180 سم، التصوير عند الشهيق العميق", "de":"Zentralstrahl auf Höhe Th7, Film-Fokus-Abstand 180 cm, Aufnahme bei tiefer Inspiration"},
   {"label":{"ar":"أخطاء شائعة","de":"Häufige Fehler"}, "ar":"دوران المريض يسبب عدم تناسق الترقوتين، نقص الشهيق يقلّل وضوح قاعدتي الرئتين", "de":"Rotation führt zu asymmetrischen Klavikulae, unzureichende Inspiration verschlechtert die Beurteilbarkeit der Lungenbasen"}
 ]'::jsonb),
('xray', 'الركبة — AP / جانبي (Knie)', 'Knie — a.p. / seitlich', 2,
 '[
   {"label":{"ar":"الاستطباب","de":"Indikation"}, "ar":"تقييم الكسور، التنكس المفصلي، الانصبابات", "de":"Beurteilung von Frakturen, Gelenkdegeneration, Gelenkergüssen"},
   {"label":{"ar":"الوضعية","de":"Positionierung"}, "ar":"AP: استلقاء، الساق ممدودة، الرضفة بمنتصف المفصل — جانبي: استلقاء جانبي مع ثني الركبة 20–30°", "de":"a.p.: Rückenlage, Bein gestreckt, Patella mittig — seitlich: Seitenlage, Knie 20–30° gebeugt"},
   {"label":{"ar":"المعايير","de":"Parameter"}, "ar":"الشعاع المركزي 1 سم تحت قمة الرضفة", "de":"Zentralstrahl 1 cm unterhalb der Patellaspitze"},
   {"label":{"ar":"أخطاء شائعة","de":"Häufige Fehler"}, "ar":"ثني زائد للركبة بالوضعية الجانبية يشوّه مساحة المفصل", "de":"Übermäßige Beugung in Seitenlage verzerrt den Gelenkspalt"}
 ]'::jsonb),
('xray', 'الفقرات القطنية — AP / جانبي (LWS)', 'Lendenwirbelsäule — a.p. / seitlich', 3,
 '[
   {"label":{"ar":"الاستطباب","de":"Indikation"}, "ar":"آلام الظهر، الانزلاق الفقاري، الكسور", "de":"Rückenschmerzen, Spondylolisthesis, Frakturen"},
   {"label":{"ar":"الوضعية","de":"Positionierung"}, "ar":"استلقاء مع ثني الركبتين لتسطيح القوس القطني", "de":"Rückenlage mit gebeugten Knien zur Abflachung der Lendenlordose"},
   {"label":{"ar":"المعايير","de":"Parameter"}, "ar":"الشعاع المركزي عند مستوى السرة (L3–L4)، مسافة 100 سم", "de":"Zentralstrahl auf Nabelhöhe (L3–L4), Abstand 100 cm"},
   {"label":{"ar":"أخطاء شائعة","de":"Häufige Fehler"}, "ar":"عدم تثبيت الحوض يسبب دوران ظاهر بالفقرات", "de":"Unzureichende Beckenfixierung führt zu sichtbarer Wirbelrotation"}
 ]'::jsonb),
('mri', 'الدماغ — تسلسلات أساسية', 'Schädel-MRT — Basissequenzen', 1,
 '[
   {"label":{"ar":"الاستطباب","de":"Indikation"}, "ar":"السكتات، الأورام، التصلب اللويحي", "de":"Schlaganfall, Tumoren, Multiple Sklerose"},
   {"label":{"ar":"التسلسلات","de":"Sequenzen"}, "ar":"T1 لتفاصيل التشريح، T2 للسوائل والوذمة، FLAIR لإخماد سائل CSF وإظهار اللويحات", "de":"T1 für Anatomie, T2 für Flüssigkeit und Ödem, FLAIR zur Liquorsuppression und Plaque-Darstellung"},
   {"label":{"ar":"ملاحظة","de":"Hinweis"}, "ar":"DWI ضروري للتشخيص السريع للسكتة الحادة", "de":"DWI ist essenziell für die schnelle Diagnose des akuten Schlaganfalls"},
   {"label":{"ar":"أخطاء شائعة","de":"Häufige Fehler"}, "ar":"حركة المريض تسبب تشوهات شديدة بصور EPI/DWI", "de":"Patientenbewegung verursacht starke Artefakte in EPI/DWI-Sequenzen"}
 ]'::jsonb),
('mri', 'الركبة — بروتوكول', 'Knie-MRT — Protokoll', 2,
 '[
   {"label":{"ar":"الاستطباب","de":"Indikation"}, "ar":"تمزق الأربطة الصليبية، تمزق الغضروف الهلالي", "de":"Kreuzbandrupturen, Meniskusrisse"},
   {"label":{"ar":"التسلسلات","de":"Sequenzen"}, "ar":"PD fat-sat للغضروف والأربطة، T2 للسوائل", "de":"PD fat-sat für Knorpel und Bänder, T2 für Flüssigkeit"},
   {"label":{"ar":"المعايير","de":"Parameter"}, "ar":"مقاطع ساجيتال، كورونال، أكسيال — سماكة شريحة 3–4 ملم", "de":"Sagittale, koronale, axiale Schichten — Schichtdicke 3–4 mm"},
   {"label":{"ar":"أخطاء شائعة","de":"Häufige Fehler"}, "ar":"زاوية خاطئة بالساجيتال قد تخفي تمزق الرباط الصليبي الأمامي", "de":"Falscher Winkel in der Sagittalebene kann eine VKB-Ruptur verschleiern"}
 ]'::jsonb),
('mri', 'العمود الفقري — بروتوكول', 'Wirbelsäulen-MRT — Protokoll', 3,
 '[
   {"label":{"ar":"الاستطباب","de":"Indikation"}, "ar":"الانزلاق الغضروفي، ضغط النخاع الشوكي", "de":"Bandscheibenvorfall, Rückenmarkskompression"},
   {"label":{"ar":"التسلسلات","de":"Sequenzen"}, "ar":"T1 و T2 ساجيتال، أكسيال T2 على مستوى القرص", "de":"T1 und T2 sagittal, axiale T2 auf Diskushöhe"},
   {"label":{"ar":"أخطاء شائعة","de":"Häufige Fehler"}, "ar":"عدم تغطية كامل العمود قد يفوّت آفات بعيدة", "de":"Unvollständige Abdeckung der Wirbelsäule kann entfernte Läsionen übersehen"}
 ]'::jsonb),
('ct', 'الصدر — النوافذ', 'Thorax-CT — Fenstereinstellungen', 1,
 '[
   {"label":{"ar":"الاستطباب","de":"Indikation"}, "ar":"الانصمام الرئوي، العقد الرئوية، الالتهابات", "de":"Lungenembolie, Lungenknoten, Infektionen"},
   {"label":{"ar":"النوافذ","de":"Fenster"}, "ar":"نافذة الرئة: مركز -600 عرض 1500 — نافذة المنصف: مركز 50 عرض 350", "de":"Lungenfenster: Center -600 / Width 1500 — Mediastinalfenster: Center 50 / Width 350"},
   {"label":{"ar":"المعايير","de":"Parameter"}, "ar":"سماكة شريحة 1–1.5 ملم، حقن وريدي عند الاشتباه بالانصمام", "de":"Schichtdicke 1–1,5 mm, i.v. Kontrastmittel bei V.a. Embolie"},
   {"label":{"ar":"أخطاء شائعة","de":"Häufige Fehler"}, "ar":"نافذة خاطئة قد تخفي عقداً صغيرة أو تفاصيل المنصف", "de":"Falsche Fenstereinstellung kann kleine Knoten oder Mediastinaldetails verdecken"}
 ]'::jsonb),
('ct', 'الدماغ — النوافذ', 'Schädel-CT — Fenstereinstellungen', 2,
 '[
   {"label":{"ar":"الاستطباب","de":"Indikation"}, "ar":"النزف الحاد، الكسور، السكتة", "de":"Akute Blutung, Frakturen, Schlaganfall"},
   {"label":{"ar":"النوافذ","de":"Fenster"}, "ar":"نافذة الدماغ: مركز 40 عرض 80 — نافذة العظم: مركز 700 عرض 3000", "de":"Hirnfenster: Center 40 / Width 80 — Knochenfenster: Center 700 / Width 3000"},
   {"label":{"ar":"أخطاء شائعة","de":"Häufige Fehler"}, "ar":"نافذة دماغ سيئة الضبط قد تفوّت نزفاً تحت الجافية رقيقاً", "de":"Schlecht eingestelltes Hirnfenster kann ein dünnes Subduralhämatom übersehen"}
 ]'::jsonb),
('ct', 'البطن — بروتوكول', 'Abdomen-CT — Protokoll', 3,
 '[
   {"label":{"ar":"الاستطباب","de":"Indikation"}, "ar":"آلام البطن الحادة، الأورام، الخراجات", "de":"Akute Bauchschmerzen, Tumoren, Abszesse"},
   {"label":{"ar":"المعايير","de":"Parameter"}, "ar":"طور شرياني وطور وريدي بعد الحقن، تحضير المريض بالصيام", "de":"Arterielle und venöse Phase nach KM-Gabe, Patient nüchtern"},
   {"label":{"ar":"أخطاء شائعة","de":"Häufige Fehler"}, "ar":"توقيت خاطئ للطور الوريدي قد يفوّت آفات الكبد كثيرة التروية", "de":"Falsches Timing der venösen Phase kann hypervaskuläre Leberläsionen übersehen"}
 ]'::jsonb);
