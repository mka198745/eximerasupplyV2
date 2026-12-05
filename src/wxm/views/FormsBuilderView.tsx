import { databaseState } from '../../utils/databaseState';
import { useState } from 'react';
import { FormConfig, FormField, FormSubmission } from '../types';
import {
  ClipboardList,
  Plus,
  Trash2,
  Check,
  Eye,
  Mail,
  Sliders,
  Sparkles,
  Inbox,
  Filter,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Search,
  Building2,
  ChevronRight,
  User,
  Phone,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Edit2
} from 'lucide-react';

interface FormsBuilderViewProps {
  forms: FormConfig[];
  onUpdateForms: (forms: FormConfig[]) => void;
  submissions: FormSubmission[];
  onUpdateSubmissions: (submissions: FormSubmission[]) => void;
}

export function FormsBuilderView({
  forms,
  onUpdateForms,
  submissions,
  onUpdateSubmissions
}: FormsBuilderViewProps) {
  const [activeTab, setActiveTab] = useState<'builder' | 'tracker'>('builder');
  const [selectedFormId, setSelectedFormId] = useState(forms[0]?.id || '');
  const activeForm = forms.find((f) => f.id === selectedFormId) || forms[0];

  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<FormField['type']>('text');
  const [newFieldRequired, setNewFieldRequired] = useState(true);

  // Submissions state filters
  const [searchQuery, setSearchQuery] = useState('');
  const [formFilter, setFormFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null);
  const [submissionToDelete, setSubmissionToDelete] = useState<string | null>(null);

  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);

  const getFieldLabelTr = (label: string) => {
    const translations: Record<string, string> = {
      'Full Name': 'Adınız ve soyadınız',
      'Email': 'Email',
      'Company': 'Şirket',
      'Requested Product': 'Talep Edilen Ürün',
      'Requested Quantity': 'Talep Edilen Miktar',
      'Teslim Şekli': 'Teslim Şekli',
      'Delivery Terms': 'Teslim Şekli',
      'Tell us about your needs': 'Talepler/Mesaj',
      'Company Legal Name': 'Şirket Resmi Unvanı',
      'Corporate Email': 'Kurumsal E-posta',
      'Sourcing Sector': 'Tedarik Sektörü',
      'Product Specifications & Quantities': 'Ürün Özellikleri & Miktarları',
      'Manufacturer Title': 'Üretici Unvanı',
      'Authorized Officer Name': 'Yetkili Temsilci Adı',
      'Contact Phone': 'İletişim Telefonu',
      'Manufacturing Facility Location': 'Üretim Tesisi Adresi',
      'Facility Certifications': 'Tesis Sertifikaları',
      'Products': 'Üretilen Ürünler',
      'Capacity': 'Yıllık Üretim Kapasitesi',
    };
    return translations[label] || label;
  };

  const handleUpdateField = (fieldId: string, updatedField: Partial<FormField>) => {
    if (!activeForm) return;
    const updated = forms.map((f) => {
      if (f.id === activeForm.id) {
        return {
          ...f,
          fields: f.fields.map((field) => {
            if (field.id === fieldId) {
              return { ...field, ...updatedField };
            }
            return field;
          })
        };
      }
      return f;
    });
    onUpdateForms(updated);
  };

  const handleMoveField = (fieldId: string, direction: 'up' | 'down') => {
    if (!activeForm) return;
    const fields = [...activeForm.fields];
    const index = fields.findIndex((f) => f.id === fieldId);
    if (index === -1) return;
    
    if (direction === 'up' && index > 0) {
      const temp = fields[index];
      fields[index] = fields[index - 1];
      fields[index - 1] = temp;
    } else if (direction === 'down' && index < fields.length - 1) {
      const temp = fields[index];
      fields[index] = fields[index + 1];
      fields[index + 1] = temp;
    } else {
      return;
    }

    const updated = forms.map((f) => {
      if (f.id === activeForm.id) {
        return { ...f, fields };
      }
      return f;
    });
    onUpdateForms(updated);
  };

  const handleAddField = () => {
    if (!newFieldLabel.trim() || !activeForm) return;

    const newField: FormField = {
      id: `fld-${Date.now()}`,
      label: newFieldLabel,
      type: newFieldType,
      placeholder: `Enter ${newFieldLabel.toLowerCase()}...`,
      required: newFieldRequired
    };

    const updated = forms.map((f) => {
      if (f.id === activeForm.id) {
        return {
          ...f,
          fields: [...f.fields, newField]
        };
      }
      return f;
    });

    onUpdateForms(updated);
    setNewFieldLabel('');
    setNewFieldRequired(true);
  };

  const handleDeleteField = (fieldId: string) => {
    if (!activeForm) return;
    const updated = forms.map((f) => {
      if (f.id === activeForm.id) {
        return {
          ...f,
          fields: f.fields.filter((field) => field.id !== fieldId)
        };
      }
      return f;
    });
    onUpdateForms(updated);
  };

  const handleUpdateFormMeta = (key: keyof FormConfig, value: any) => {
    if (!activeForm) return;
    const updated = forms.map((f) => {
      if (f.id === activeForm.id) {
        return { ...f, [key]: value };
      }
      return f;
    });
    onUpdateForms(updated);
  };

  // Submissions handlers
  const handleUpdateStatus = (subId: string, newStatus: FormSubmission['status']) => {
    const updated = submissions.map((sub) => {
      if (sub.id === subId) {
        return { ...sub, status: newStatus };
      }
      return sub;
    });
    onUpdateSubmissions(updated);
    if (selectedSubmission?.id === subId) {
      setSelectedSubmission((prev) => prev ? { ...prev, status: newStatus } : null);
    }
  };

  const handleDeleteSubmission = (subId: string) => {
    setSubmissionToDelete(subId);
  };

  // Filtered submissions
  const filteredSubmissions = submissions.filter((sub) => {
    const matchesSearch = Object.values(sub.data).some((val) =>
      val.toLowerCase().includes(searchQuery.toLowerCase())
    ) || sub.formName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesForm = formFilter === 'all' || sub.formId === formFilter;
    const matchesStatus = statusFilter === 'all' || sub.status === statusFilter;

    return matchesSearch && matchesForm && matchesStatus;
  });

  const getStatusBadge = (status: FormSubmission['status']) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Bekliyor
          </span>
        );
      case 'reviewed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            İncelendi
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Onaylandı
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
            Reddedildi
          </span>
        );
      default:
        return null;
    }
  };

  // Stats
  const totalCount = submissions.length;
  const pendingCount = submissions.filter((s) => s.status === 'pending').length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;

  return (
    <div className="space-y-8 select-none">
      {/* Upper Navigation & Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight font-sans">
            Formlar & Başvurular
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Global tedarik zinciri talepleri için dinamik form yapıları tasarlayın ve gelen başvuruları anlık takip edin.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200/50 dark:border-slate-800 self-start lg:self-center">
          <button
            onClick={() => setActiveTab('builder')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === 'builder'
                ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100'
            }`}
          >
            <ClipboardList size={14} />
            Form Oluşturucu
          </button>
          <button
            onClick={() => setActiveTab('tracker')}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === 'tracker'
                ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100'
            }`}
          >
            <Inbox size={14} />
            Form Başvuru Takip
            {pendingCount > 0 && (
              <span className="bg-amber-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
                {pendingCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'builder' ? (
        // ==================== TAB: FORM BUILDER ====================
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800/50">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-500">Düzenlenecek Formu Seçin:</span>
              <select
                value={selectedFormId}
                onChange={(e) => setSelectedFormId(e.target.value)}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none cursor-pointer shadow-xs"
              >
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name === 'Corporate General Sourcing Request'
                      ? 'Kurumsal Genel Tedarik Talebi'
                      : f.name === 'Manufacturer & Supplier Application'
                      ? 'Üretici & Tedarikçi Başvuru Formu'
                      : f.name}{' '}
                    ({submissions.filter((s) => s.formId === f.id).length} başvuru)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Form Settings and Fields */}
            <div className="lg:col-span-7 space-y-6">
              {/* Fields List */}
              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-6">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <Sliders size={16} className="text-blue-500" />
                  Form Giriş Alanı Parametreleri
                </h3>

                 <div className="space-y-3">
                  {activeForm?.fields.map((field, idx) => {
                    const isEditing = editingFieldId === field.id;
                    return (
                      <div
                        key={field.id}
                        className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl space-y-3"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                              {getFieldLabelTr(field.label)}
                            </span>
                            <span className="text-[9px] font-mono font-bold bg-slate-200 dark:bg-slate-850 text-slate-500 px-1.5 py-0.5 rounded uppercase">
                              {field.type === 'text'
                                ? 'KISA METİN'
                                : field.type === 'email'
                                ? 'E-POSTA'
                                : field.type === 'tel'
                                ? 'TELEFON'
                                : field.type === 'textarea'
                                ? 'UZUN METİN'
                                : field.type === 'checkbox'
                                ? 'ÇOKLU SEÇİM'
                                : 'AÇILIR MENÜ'}
                            </span>
                            {field.required && (
                              <span className="text-[8px] font-bold text-red-500 font-mono">ZORUNLU</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {/* Reordering buttons */}
                            <button
                              onClick={() => handleMoveField(field.id, 'up')}
                              disabled={idx === 0}
                              className={`p-1 rounded-lg transition-colors cursor-pointer text-slate-400 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-900 ${
                                idx === 0 ? "opacity-30 cursor-not-allowed hover:text-slate-400 hover:bg-transparent" : ""
                              }`}
                              title="Yukarı Taşı"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              onClick={() => handleMoveField(field.id, 'down')}
                              disabled={idx === activeForm.fields.length - 1}
                              className={`p-1 rounded-lg transition-colors cursor-pointer text-slate-400 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-900 ${
                                idx === activeForm.fields.length - 1 ? "opacity-30 cursor-not-allowed hover:text-slate-400 hover:bg-transparent" : ""
                              }`}
                              title="Aşağı Taşı"
                            >
                              <ArrowDown size={13} />
                            </button>
                            {/* Edit Toggle button */}
                            <button
                              onClick={() => setEditingFieldId(isEditing ? null : field.id)}
                              className={`p-1 rounded-lg transition-colors cursor-pointer text-slate-400 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-900 ${
                                isEditing ? "text-blue-500 bg-blue-50 dark:bg-blue-950/30" : ""
                              }`}
                              title="Düzenle"
                            >
                              <Edit2 size={13} />
                            </button>
                            {/* Delete button */}
                            <button
                              onClick={() => handleDeleteField(field.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors cursor-pointer"
                              title="Sil"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Inline editor */}
                        {isEditing && (
                          <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 block">Alan Etiketi (Etiket)</label>
                                <input
                                  type="text"
                                  value={field.label}
                                  onChange={(e) => handleUpdateField(field.id, { label: e.target.value })}
                                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md outline-none text-slate-800 dark:text-slate-200 font-medium"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 block">Yer Tutucu (Placeholder)</label>
                                <input
                                  type="text"
                                  value={field.placeholder || ''}
                                  onChange={(e) => handleUpdateField(field.id, { placeholder: e.target.value })}
                                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md outline-none text-slate-800 dark:text-slate-200"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-400 block">Alan Türü</label>
                                <select
                                  value={field.type}
                                  onChange={(e) => handleUpdateField(field.id, { type: e.target.value as FormField['type'] })}
                                  className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md outline-none text-slate-700 dark:text-slate-300"
                                >
                                  <option value="text">Kısa Metin</option>
                                  <option value="email">E-posta</option>
                                  <option value="tel">Telefon</option>
                                  <option value="textarea">Uzun Metin (Text Area)</option>
                                  <option value="select">Açılır Seçim Menüsü</option>
                                  <option value="checkbox">Onay Kutusu (Checkbox)</option>
                                </select>
                              </div>
                              <div className="flex items-end pb-1">
                                <button
                                  onClick={() => handleUpdateField(field.id, { required: !field.required })}
                                  className={`w-full py-1.5 text-[10px] font-semibold rounded-md border cursor-pointer transition-all ${
                                    field.required
                                      ? "bg-red-500/10 text-red-600 border-red-500/20"
                                      : "bg-slate-100 dark:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400"
                                  }`}
                                >
                                  {field.required ? 'Zorunlu Alan' : 'İsteğe Bağlı'}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Add Field Inputs */}
                <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 space-y-4">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Yeni Form Alanı Ekle</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400">Alan Adı (Label)</label>
                      <input
                        type="text"
                        placeholder="Örn: Sertifika Bilgisi"
                        value={newFieldLabel}
                        onChange={(e) => setNewFieldLabel(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-lg outline-none text-slate-800 dark:text-slate-200"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400">Veri Giriş Türü</label>
                      <select
                        value={newFieldType}
                        onChange={(e) => setNewFieldType(e.target.value as FormField['type'])}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 outline-none"
                      >
                        <option value="text">Kısa Metin</option>
                        <option value="email">E-posta</option>
                        <option value="tel">Telefon</option>
                        <option value="textarea">Uzun Metin (Text Area)</option>
                        <option value="select">Açılır Seçim Menüsü</option>
                        <option value="checkbox">Onay Kutusu (Checkbox)</option>
                      </select>
                    </div>

                    <div className="flex items-end pb-1.5 gap-2">
                      <button
                        onClick={() => setNewFieldRequired(!newFieldRequired)}
                        className={`flex-1 py-1.5 text-[10px] font-semibold rounded-lg border cursor-pointer transition-all ${
                          newFieldRequired
                            ? 'bg-red-500/10 text-red-600 border-red-500/20'
                            : 'bg-slate-200 dark:bg-slate-850 border-transparent text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {newFieldRequired ? 'Zorunlu Alan' : 'İsteğe Bağlı'}
                      </button>
                      <button
                        onClick={handleAddField}
                        className="px-4 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-lg cursor-pointer"
                      >
                        Ekle
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* API and Metadata */}
              <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <Mail size={16} className="text-blue-500" />
                  Bildirimler & API Entegrasyonları
                </h3>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">API Alıcı Adresi (Endpoint URL)</label>
                    <input
                      type="text"
                      value={activeForm?.submitEndpoint || ''}
                      onChange={(e) => handleUpdateFormMeta('submitEndpoint', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl outline-none font-mono text-slate-700 dark:text-slate-300"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500">Bildirim Gönderilecek E-posta Adresi</label>
                    <input
                      type="text"
                      value={activeForm?.emailNotifications || ''}
                      onChange={(e) => handleUpdateFormMeta('emailNotifications', e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl outline-none text-slate-700 dark:text-slate-300"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Visual Preview */}
            <div className="lg:col-span-5">
              <div className="p-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl space-y-6 h-full">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Eye size={12} />
                    Dinamik Canlı Önizleme Alanı
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed">Formun sayfada nasıl görüneceğini gerçek zamanlı simüle eder.</p>
                </div>

                <div className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl space-y-4 shadow-sm text-xs">
                  <span className="text-xs font-bold text-slate-950 dark:text-white block border-b border-slate-100 dark:border-slate-800 pb-2">
                    {activeForm?.name === 'Corporate General Sourcing Request'
                      ? 'Kurumsal Genel Tedarik Talebi'
                      : activeForm?.name === 'Manufacturer & Supplier Application'
                      ? 'Üretici & Tedarikçi Başvuru Formu'
                      : activeForm?.name}
                  </span>

                  <div className="space-y-3">
                    {activeForm?.fields.map((f) => (
                      <div key={f.id} className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-500 block">
                          {getFieldLabelTr(f.label)}{' '}
                          {f.required && <span className="text-red-500">*</span>}
                        </span>
                        {f.type === 'textarea' ? (
                          <div className="h-12 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg" />
                        ) : f.type === 'checkbox' || f.type === 'select' ? (
                          <div className="h-8 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg flex items-center justify-between px-2 text-slate-400 text-[10px]">
                            <span>Seçim yapın...</span>
                            <span className="text-xs">▼</span>
                          </div>
                        ) : (
                          <div className="h-8 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg flex items-center px-2 text-slate-400 text-[10px] italic">
                            {f.placeholder}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    style={{ backgroundColor: '#1d4ed8' }}
                    className="w-full py-2 rounded-lg text-white font-bold text-center text-xs cursor-default"
                  >
                    {activeForm?.submitButtonText || 'Gönder'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        // ==================== TAB: SUBMISSION TRACKING ====================
        <div className="space-y-6">
          {/* Stats Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-4 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <Inbox size={20} />
              </div>
              <div>
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Toplam Başvuru</div>
                <div className="text-lg font-black text-slate-900 dark:text-slate-100">{totalCount} Adet</div>
              </div>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-4 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Clock size={20} />
              </div>
              <div>
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">İşlem Bekleyen</div>
                <div className="text-lg font-black text-slate-900 dark:text-slate-100">{pendingCount} Adet</div>
              </div>
            </div>
            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex items-center gap-4 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">Onaylanan</div>
                <div className="text-lg font-black text-slate-900 dark:text-slate-100">{approvedCount} Adet</div>
              </div>
            </div>
          </div>

          {/* Filters & Actions Bar */}
          <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Search */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <input
                type="text"
                placeholder="Başvurularda ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200"
              />
            </div>

            {/* Selector Filters */}
            <div className="flex flex-wrap gap-3 w-full md:w-auto">
              <div className="flex items-center gap-1.5 text-xs">
                <Filter size={12} className="text-slate-400" />
                <span className="font-bold text-slate-500">Form:</span>
                <select
                  value={formFilter}
                  onChange={(e) => setFormFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 outline-none cursor-pointer"
                >
                  <option value="all">Tüm Formlar</option>
                  {forms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name === 'Corporate General Sourcing Request'
                        ? 'Kurumsal Genel Tedarik'
                        : f.name === 'Manufacturer & Supplier Application'
                        ? 'Tedarikçi Başvurusu'
                        : f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-bold text-slate-500">Durum:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-[11px] font-bold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 outline-none cursor-pointer"
                >
                  <option value="all">Tüm Durumlar</option>
                  <option value="pending">Bekliyor</option>
                  <option value="reviewed">İncelendi</option>
                  <option value="approved">Onaylandı</option>
                  <option value="rejected">Reddedildi</option>
                </select>
              </div>
            </div>
          </div>

          {/* Submissions List / Grid */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
            {filteredSubmissions.length === 0 ? (
              <div className="p-12 text-center text-slate-500">
                <Inbox size={40} className="mx-auto mb-3 opacity-30 text-slate-400" />
                <p className="text-sm font-bold">Arama kriterlerine uygun başvuru bulunamadı.</p>
                <p className="text-xs text-slate-400 mt-1">Lütfen filtreleri sıfırlamayı veya aramayı değiştirmeyi deneyin.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-150 dark:divide-slate-800/60">
                {filteredSubmissions.map((sub) => {
                  const companyName =
                    sub.data['Company Legal Name'] || sub.data['Manufacturer Title'] || 'Bilinmeyen Gönderici';
                  const emailOrPhone =
                    sub.data['Corporate Email'] || sub.data['Contact Phone'] || 'İletişim yok';

                  return (
                    <div
                      key={sub.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-950/40 transition-all duration-150"
                    >
                      {/* Left: Info */}
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-black text-blue-600 dark:text-blue-400 bg-blue-500/5 px-2 py-0.5 rounded-lg border border-blue-500/10">
                            {sub.formName === 'Corporate General Sourcing Request'
                              ? 'Kurumsal Genel Tedarik'
                              : sub.formName === 'Manufacturer & Supplier Application'
                              ? 'Üretici & Tedarikçi'
                              : sub.formName}
                          </span>
                          <span className="text-[10px] text-slate-400 font-semibold font-mono">{sub.submittedAt}</span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <Building2 size={14} className="text-slate-400" />
                          {companyName}
                        </h4>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5">
                          <Mail size={12} className="opacity-70" />
                          {emailOrPhone}
                        </p>
                      </div>

                      {/* Right: Actions and Status */}
                      <div className="flex items-center gap-3 self-end sm:self-center">
                        {getStatusBadge(sub.status)}

                        <button
                          onClick={() => setSelectedSubmission(sub)}
                          className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                        >
                          Detayları Gör
                          <ChevronRight size={14} />
                        </button>

                        <button
                          onClick={() => handleDeleteSubmission(sub.id)}
                          className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer"
                          title="Başvuruyu Sil"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Submission Detail Drawer Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[9999] flex justify-end">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col justify-between border-l border-slate-200 dark:border-slate-800 animate-slide-in">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-150 dark:border-slate-800/80 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest block mb-1">
                  Başvuru Detay Kartı
                </span>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {selectedSubmission.formName === 'Corporate General Sourcing Request'
                    ? 'Kurumsal Genel Tedarik Talebi'
                    : selectedSubmission.formName === 'Manufacturer & Supplier Application'
                    ? 'Üretici & Tedarikçi Başvurusu'
                    : selectedSubmission.formName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <XCircle size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Submission Date and ID */}
              <div className="flex justify-between text-xs bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-150 dark:border-slate-900 font-mono text-slate-500">
                <span>Başvuru ID: {selectedSubmission.id}</span>
                <span>Tarih: {selectedSubmission.submittedAt}</span>
              </div>

              {/* Status Manager Panel */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-900 rounded-xl space-y-3">
                <span className="text-xs font-bold text-slate-500 block">Durum Güncelle</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { status: 'pending' as const, label: 'Bekliyor', color: 'border-amber-500/20 text-amber-600 dark:text-amber-400 hover:bg-amber-500/5' },
                    { status: 'reviewed' as const, label: 'İncelendi', color: 'border-blue-500/20 text-blue-600 dark:text-blue-400 hover:bg-blue-500/5' },
                    { status: 'approved' as const, label: 'Onaylandı', color: 'border-emerald-500/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/5' },
                    { status: 'rejected' as const, label: 'Reddedildi', color: 'border-red-500/20 text-red-600 dark:text-red-400 hover:bg-red-500/5' }
                  ].map((btn) => (
                    <button
                      key={btn.status}
                      onClick={() => handleUpdateStatus(selectedSubmission.id, btn.status)}
                      className={`py-1.5 px-3 text-xs font-bold border rounded-lg transition-all cursor-pointer text-center ${
                        selectedSubmission.status === btn.status
                          ? btn.status === 'pending'
                            ? 'bg-amber-500 text-white border-transparent'
                            : btn.status === 'reviewed'
                            ? 'bg-blue-600 text-white border-transparent'
                            : btn.status === 'approved'
                            ? 'bg-emerald-600 text-white border-transparent'
                            : 'bg-red-600 text-white border-transparent'
                          : `bg-white dark:bg-slate-900 ${btn.color}`
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submitted Custom Data Fields */}
              <div className="space-y-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Başvuru Bilgileri</span>
                <div className="space-y-4">
                  {Object.entries(selectedSubmission.data).map(([key, val]) => (
                    <div
                      key={key}
                      className="p-3 bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-xl space-y-1"
                    >
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                        {getFieldLabelTr(key)}
                      </label>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                        {val}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer Controls */}
            <div className="p-4 border-t border-slate-150 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex gap-3">
              <button
                onClick={() => handleDeleteSubmission(selectedSubmission.id)}
                className="flex-1 py-2.5 text-xs font-bold text-red-600 bg-red-500/5 hover:bg-red-500/10 rounded-xl border border-red-500/20 transition-all cursor-pointer text-center"
              >
                Kalıcı Olarak Sil
              </button>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="flex-1 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-200 dark:bg-slate-800 hover:bg-slate-250 dark:hover:bg-slate-750 rounded-xl transition-all cursor-pointer text-center"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {submissionToDelete && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[10000] flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 space-y-4">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/25 flex items-center justify-center text-red-600 dark:text-red-400 mx-auto animate-bounce">
                <Trash2 size={24} />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-sans">Başvuruyu Sil</h3>
              <p className="text-xs text-slate-500 dark:text-slate-455 leading-relaxed font-sans">
                Bu başvuruyu kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setSubmissionToDelete(null)}
                className="flex-1 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 rounded-xl transition-all cursor-pointer"
              >
                İptal Et
              </button>
              <button
                onClick={() => {
                  const updated = submissions.filter((sub) => sub.id !== submissionToDelete);
                  onUpdateSubmissions(updated);
                  
                  // Update current databaseState as well to trigger storage event if any
                  databaseState.setItem('wxm_submissions', JSON.stringify(updated));
                  window.dispatchEvent(new Event('wxm_data_updated'));
                  
                  if (selectedSubmission?.id === submissionToDelete) {
                    setSelectedSubmission(null);
                  }
                  setSubmissionToDelete(null);
                }}
                className="flex-1 py-2 text-xs font-bold bg-red-600 hover:bg-red-500 text-white rounded-xl transition-all cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
