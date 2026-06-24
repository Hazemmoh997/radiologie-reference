'use client';

import { useState, useEffect } from 'react';

const MODALITY_META = {
  xray: { ar: 'التصوير الشعاعي التقليدي', de: 'Konventionelles Röntgen', label: '01 / X-RAY' },
  mri: { ar: 'الرنين المغناطيسي', de: 'Magnetresonanztomographie', label: '02 / MRI' },
  ct: { ar: 'التصوير المقطعي المحوسب', de: 'Computertomographie', label: '03 / CT' },
};

const EMPTY_FORM = () => ({
  title_ar: '',
  title_de: '',
  rows: [{ label_ar: '', label_de: '', value_ar: '', value_de: '' }],
});

export default function ReferenceApp() {
  const [lang, setLang] = useState('ar');
  const [cases, setCases] = useState({ xray: [], mri: [], ct: [] });
  const [loading, setLoading] = useState(true);
  const [adminMode, setAdminMode] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [modal, setModal] = useState(null); // { modality, id, form }
  const [toast, setToast] = useState('');
  const [deleteArmed, setDeleteArmed] = useState(null);

  useEffect(() => {
    document.body.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  }, [lang]);

  useEffect(() => {
    fetchCases();
  }, []);

  const t = (obj) => (lang === 'ar' ? obj.ar : obj.de);

  function showToastMsg(ar, de) {
    setToast(lang === 'ar' ? ar : de);
    setTimeout(() => setToast(''), 2500);
  }

  async function fetchCases() {
    setLoading(true);
    try {
      const res = await fetch('/api/cases');
      const data = await res.json();
      setCases(data);
    } catch (e) {
      showToastMsg('فشل تحميل البيانات', 'Laden fehlgeschlagen');
    } finally {
      setLoading(false);
    }
  }

  function jumpTo(m) {
    document.getElementById('sec-' + m)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function tryToggleAdmin() {
    if (adminMode) {
      setAdminMode(false);
      setAdminPassword('');
      return;
    }
    setShowPasswordPrompt(true);
  }

  function confirmPassword() {
    setAdminPassword(passwordInput);
    setAdminMode(true);
    setShowPasswordPrompt(false);
    setPasswordInput('');
  }

  async function apiMutate(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-admin-password': adminPassword },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) {
      showToastMsg('كلمة السر غير صحيحة', 'Falsches Passwort');
      setAdminMode(false);
      setAdminPassword('');
      throw new Error('unauthorized');
    }
    if (!res.ok) {
      showToastMsg('حدث خطأ، حاول مرة أخرى', 'Ein Fehler ist aufgetreten');
      throw new Error('failed');
    }
    return res.json();
  }

  function openAddModal(modality) {
    setModal({ modality, id: null, form: EMPTY_FORM() });
  }

  function openEditModal(modality, item) {
    setModal({
      modality,
      id: item.id,
      form: {
        title_ar: item.title.ar,
        title_de: item.title.de,
        rows: item.rows.map((r) => ({
          label_ar: r.label.ar,
          label_de: r.label.de,
          value_ar: r.ar,
          value_de: r.de,
        })),
      },
    });
  }

  function closeModal() {
    setModal(null);
  }

  function updateModalField(field, value) {
    setModal((m) => ({ ...m, form: { ...m.form, [field]: value } }));
  }

  function updateRowField(idx, field, value) {
    setModal((m) => {
      const rows = [...m.form.rows];
      rows[idx] = { ...rows[idx], [field]: value };
      return { ...m, form: { ...m.form, rows } };
    });
  }

  function addRow() {
    setModal((m) => ({
      ...m,
      form: { ...m.form, rows: [...m.form.rows, { label_ar: '', label_de: '', value_ar: '', value_de: '' }] },
    }));
  }

  function removeRow(idx) {
    setModal((m) => {
      const rows = m.form.rows.filter((_, i) => i !== idx);
      return { ...m, form: { ...m.form, rows } };
    });
  }

  async function saveCase() {
    if (!modal.form.title_ar.trim() && !modal.form.title_de.trim()) {
      showToastMsg('يلزم عنوان', 'Titel erforderlich');
      return;
    }
    const rows = modal.form.rows
      .filter((r) => r.label_ar || r.label_de || r.value_ar || r.value_de)
      .map((r) => ({
        label: { ar: r.label_ar, de: r.label_de },
        ar: r.value_ar,
        de: r.value_de,
      }));

    const payload = {
      modality: modal.modality,
      title_ar: modal.form.title_ar,
      title_de: modal.form.title_de,
      rows,
    };

    try {
      if (modal.id) {
        await apiMutate('PUT', `/api/cases/${modal.id}`, payload);
      } else {
        await apiMutate('POST', '/api/cases', payload);
      }
      showToastMsg('تم الحفظ', 'Gespeichert');
      closeModal();
      fetchCases();
    } catch (e) {
      /* toast already shown */
    }
  }

  function armDelete(id) {
    if (deleteArmed === id) {
      doDelete(id);
      setDeleteArmed(null);
      return;
    }
    setDeleteArmed(id);
    setTimeout(() => setDeleteArmed((cur) => (cur === id ? null : cur)), 3000);
  }

  async function doDelete(id) {
    try {
      await apiMutate('DELETE', `/api/cases/${id}`);
      showToastMsg('تم الحذف', 'Gelöscht');
      fetchCases();
    } catch (e) {
      /* toast already shown */
    }
  }

  if (loading) {
    return (
      <main>
        <div className="loading">{lang === 'ar' ? 'جاري التحميل…' : 'Wird geladen…'}</div>
      </main>
    );
  }

  return (
    <>
      <header>
        <div className="brand">
          <div className="brand-mark" />
          <div className="brand-text">
            {lang === 'ar' ? 'مرجع التصوير الطبي' : 'Bildgebungs-Referenz'}
            <span className="sub">RADIOLOGY POSITIONING &amp; PROTOCOLS</span>
          </div>
        </div>
        <div className="header-controls">
          <button className={'admin-toggle' + (adminMode ? ' active' : '')} onClick={tryToggleAdmin}>
            ⚙ {lang === 'ar' ? 'وضع التحرير' : 'Bearbeitungsmodus'}
          </button>
          <div className="lang-toggle">
            <button className={lang === 'ar' ? 'active' : ''} onClick={() => setLang('ar')}>
              AR · العربية
            </button>
            <button className={lang === 'de' ? 'active' : ''} onClick={() => setLang('de')}>
              DE · Deutsch
            </button>
          </div>
        </div>
      </header>

      <main>
        <div className="hero">
          <h1>
            {lang === 'ar'
              ? 'دليلك السريع لوضعيات التصوير والبروتوكولات'
              : 'Ihr Schnellreferenz für Positionierung und Protokolle'}
          </h1>
          <p>
            {lang === 'ar'
              ? 'مرجع موحّد للتصوير الشعاعي التقليدي، الرنين المغناطيسي، والتصوير المقطعي — بالعربي والألماني.'
              : 'Eine vereinte Referenz für konventionelles Röntgen, MRT und CT — auf Arabisch und Deutsch.'}
          </p>
          <div className="lightbox">
            {Object.keys(MODALITY_META).map((m) => (
              <div key={m} className="panel active" data-m={m} onClick={() => jumpTo(m)}>
                <div className="glow" />
                <div className="modality-label">{MODALITY_META[m].label}</div>
                <div className="modality-name">{t(MODALITY_META[m])}</div>
              </div>
            ))}
          </div>
        </div>

        {Object.keys(MODALITY_META).map((m) => (
          <section className="modality" id={'sec-' + m} data-m={m} key={m}>
            <div className="section-head">
              <span className="dot" />
              <h2>{t(MODALITY_META[m])}</h2>
              <span className="count">{(cases[m] || []).length}</span>
              {adminMode && (
                <button className="add-case-btn" onClick={() => openAddModal(m)}>
                  + {lang === 'ar' ? 'إضافة حالة' : 'Fall hinzufügen'}
                </button>
              )}
            </div>
            <div className="cards">
              {(cases[m] || []).length === 0 && (
                <p style={{ color: 'var(--muted)', fontSize: 13 }}>
                  {lang === 'ar' ? 'لا توجد حالات بعد.' : 'Noch keine Fälle.'}
                </p>
              )}
              {(cases[m] || []).map((item) => (
                <div className="card" data-m={m} key={item.id}>
                  <div className="card-head">
                    <h3>{t(item.title)}</h3>
                    {adminMode && (
                      <div className="card-actions">
                        <button className="icon-btn" onClick={() => openEditModal(m, item)}>
                          {lang === 'ar' ? 'تعديل' : 'Bearbeiten'}
                        </button>
                        <button className="icon-btn danger" onClick={() => armDelete(item.id)}>
                          {deleteArmed === item.id
                            ? lang === 'ar' ? 'تأكيد الحذف؟' : 'Wirklich löschen?'
                            : lang === 'ar' ? 'حذف' : 'Löschen'}
                        </button>
                      </div>
                    )}
                  </div>
                  {item.rows.map((r, i) => (
                    <div className="row" key={i}>
                      <div className="label">{t(r.label)}</div>
                      <div className="value">{t(r)}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>
        ))}

        <footer>
          <div className="disclaimer">
            {lang === 'ar'
              ? '⚠ محتوى مرجعي تعليمي وليس بديلاً عن بروتوكولات قسم الأشعة في مؤسستك. حدّث البيانات حسب معايير عملك.'
              : '⚠ Lehrreferenz, kein Ersatz für die Protokolle Ihrer radiologischen Abteilung. Bitte gemäß Ihren Arbeitsstandards aktualisieren.'}
          </div>
        </footer>
      </main>

      {showPasswordPrompt && (
        <div className="modal-overlay" onClick={() => setShowPasswordPrompt(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <h2>{lang === 'ar' ? 'كلمة سر وضع التحرير' : 'Passwort für Bearbeitungsmodus'}</h2>
            <div className="field-group">
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && confirmPassword()}
                autoFocus
              />
            </div>
            <div className="modal-actions">
              <button className="btn primary" onClick={confirmPassword}>
                {lang === 'ar' ? 'دخول' : 'Bestätigen'}
              </button>
              <button className="btn ghost" onClick={() => setShowPasswordPrompt(false)}>
                {lang === 'ar' ? 'إلغاء' : 'Abbrechen'}
              </button>
            </div>
          </div>
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>
              {modal.id
                ? lang === 'ar' ? 'تعديل حالة' : 'Fall bearbeiten'
                : lang === 'ar' ? 'إضافة حالة جديدة' : 'Neuen Fall hinzufügen'}
            </h2>
            <div className="field-pair" style={{ marginBottom: 14 }}>
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label>{lang === 'ar' ? 'العنوان (عربي)' : 'Titel (Arabisch)'}</label>
                <input
                  type="text"
                  value={modal.form.title_ar}
                  onChange={(e) => updateModalField('title_ar', e.target.value)}
                />
              </div>
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label>{lang === 'ar' ? 'العنوان (ألماني)' : 'Titel (Deutsch)'}</label>
                <input
                  type="text"
                  value={modal.form.title_de}
                  onChange={(e) => updateModalField('title_de', e.target.value)}
                />
              </div>
            </div>

            {modal.form.rows.map((row, idx) => (
              <div className="row-block" key={idx}>
                <button className="remove-row" onClick={() => removeRow(idx)}>
                  ✕
                </button>
                <div className="field-pair" style={{ marginBottom: 8 }}>
                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label>{lang === 'ar' ? 'اسم الحقل (عربي)' : 'Feldname (Arabisch)'}</label>
                    <input
                      type="text"
                      value={row.label_ar}
                      onChange={(e) => updateRowField(idx, 'label_ar', e.target.value)}
                    />
                  </div>
                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label>{lang === 'ar' ? 'اسم الحقل (ألماني)' : 'Feldname (Deutsch)'}</label>
                    <input
                      type="text"
                      value={row.label_de}
                      onChange={(e) => updateRowField(idx, 'label_de', e.target.value)}
                    />
                  </div>
                </div>
                <div className="field-pair">
                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label>{lang === 'ar' ? 'المحتوى (عربي)' : 'Inhalt (Arabisch)'}</label>
                    <textarea
                      value={row.value_ar}
                      onChange={(e) => updateRowField(idx, 'value_ar', e.target.value)}
                    />
                  </div>
                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label>{lang === 'ar' ? 'المحتوى (ألماني)' : 'Inhalt (Deutsch)'}</label>
                    <textarea
                      value={row.value_de}
                      onChange={(e) => updateRowField(idx, 'value_de', e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))}

            <button className="add-row-btn" onClick={addRow}>
              + {lang === 'ar' ? 'إضافة سطر' : 'Zeile hinzufügen'}
            </button>

            <div className="modal-actions">
              <button className="btn primary" onClick={saveCase}>
                {lang === 'ar' ? 'حفظ' : 'Speichern'}
              </button>
              <button className="btn ghost" onClick={closeModal}>
                {lang === 'ar' ? 'إلغاء' : 'Abbrechen'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast show">{toast}</div>}
    </>
  );
}
