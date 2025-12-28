
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { TURKEY_CITIES } from './data/turkeyData';
import { PREDEFINED_DEALERS } from './data/predefinedDealers';
import { Dealer, ViewType, UserRole } from './types';
import { analyzeDistribution } from './services/geminiService';
import { exportToCSV, exportToJSON } from './utils/exportUtils';

const App: React.FC = () => {
  const [role, setRole] = useState<UserRole>(null);
  const [userName, setUserName] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [view, setView] = useState<ViewType>('list');
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [activeCity, setActiveCity] = useState<string>('');
  const [selectedDistricts, setSelectedDistricts] = useState<string[]>([]);
  const [dealerName, setDealerName] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedData = localStorage.getItem('dealer_data');
    const savedUser = localStorage.getItem('app_user');
    if (savedData) setDealers(JSON.parse(savedData));
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setRole(parsed.role);
      setUserName(parsed.userName);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('dealer_data', JSON.stringify(dealers));
  }, [dealers]);

  const handleLogin = (e: React.FormEvent, selectedRole: UserRole) => {
    e.preventDefault();
    if (!userName.trim()) {
      alert('Lütfen isminizi giriniz.');
      return;
    }

    if (selectedRole === 'admin') {
      if (password !== '956373') {
        alert('Hatalı Yönetici Şifresi! Lütfen tekrar deneyiniz.');
        return;
      }
    }

    const userData = { role: selectedRole, userName };
    localStorage.setItem('app_user', JSON.stringify(userData));
    setRole(selectedRole);
    setView(selectedRole === 'admin' ? 'admin' : 'list');
  };

  const logout = () => {
    localStorage.removeItem('app_user');
    setRole(null);
    setUserName('');
    setPassword('');
  };

  const handleAddDealer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealerName || !activeCity || selectedDistricts.length === 0) {
      alert('Lütfen tüm alanları doldurun ve en az bir ilçe seçin.');
      return;
    }

    const newDealer: Dealer = {
      id: crypto.randomUUID(),
      name: dealerName,
      city: activeCity,
      selectedDistricts: selectedDistricts,
      createdAt: new Date().toLocaleString('tr-TR'),
      notes: notes,
      createdBy: userName
    };

    setDealers([...dealers, newDealer]);
    resetForm();
    setView('list');
  };

  const resetForm = () => {
    setDealerName('');
    setActiveCity('');
    setSelectedDistricts([]);
    setNotes('');
  };

  const toggleDistrict = (district: string) => {
    setSelectedDistricts(prev => 
      prev.includes(district) ? prev.filter(d => d !== district) : [...prev, district]
    );
  };

  const deleteDealer = (id: string) => {
    if (window.confirm('Bu kaydı silmek istediğinize emin misiniz?')) {
      setDealers(dealers.filter(d => d.id !== id));
    }
  };

  const runAnalysis = async () => {
    setIsAnalyzing(true);
    const result = await analyzeDistribution(dealers);
    setAnalysisResult(result);
    setIsAnalyzing(false);
    setView('analytics');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (Array.isArray(imported)) {
          const existingIds = new Set(dealers.map(d => d.id));
          const newEntries = imported.filter(d => !existingIds.has(d.id));
          setDealers([...dealers, ...newEntries]);
          alert(`${newEntries.length} yeni kayıt içe aktarıldı.`);
        }
      } catch (err) {
        alert('Dosya formatı hatalı.');
      }
    };
    reader.readAsText(file);
  };

  const filteredDealers = role === 'admin' ? dealers : dealers.filter(d => d.createdBy === userName);
  const districtsOfCity = TURKEY_CITIES.find(c => c.name === activeCity)?.districts || [];

  // Grouping dealers by city for admin view
  const cityGroups = useMemo(() => {
    const groups: Record<string, Dealer[]> = {};
    dealers.forEach(d => {
      if (!groups[d.city]) groups[d.city] = [];
      groups[d.city].push(d);
    });
    return groups;
  }, [dealers]);

  if (!role) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-100 via-slate-100 to-slate-200">
        <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl shadow-indigo-200/50 overflow-hidden border border-slate-200">
          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-10 text-center text-white relative">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <i className="fas fa-shield-halved text-8xl"></i>
            </div>
            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-6 border border-white/30 shadow-xl">
              <i className="fas fa-user-lock text-3xl"></i>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight mb-2">Sistem Girişi</h1>
            <p className="text-indigo-100 font-medium opacity-90 italic">Bayi Bölge Yönetim Paneli</p>
          </div>
          <div className="p-10">
            <form className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-900 ml-1">Kullanıcı Tanımı</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                    <i className="fas fa-user"></i>
                  </span>
                  <input 
                    type="text" 
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="Adınız veya Bayi Kodunuz"
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-slate-300 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition-all text-slate-900 font-bold placeholder:text-slate-400"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-900 ml-1">Admin Doğrulama <span className="text-indigo-600 font-semibold lowercase">(Sadece yönetici girişi için)</span></label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                    <i className="fas fa-key"></i>
                  </span>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-slate-300 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition-all text-slate-900 font-bold placeholder:text-slate-400"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <button 
                  onClick={(e) => handleLogin(e, 'dealer')}
                  className="bg-slate-50 hover:bg-slate-100 text-slate-700 py-4 rounded-2xl font-bold transition-all border border-slate-300 shadow-sm active:scale-95 flex flex-col items-center gap-1"
                >
                  <span className="text-[10px] uppercase tracking-widest opacity-60">Giriş</span>
                  Bayi
                </button>
                <button 
                  onClick={(e) => handleLogin(e, 'admin')}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl font-bold shadow-lg shadow-indigo-200 transition-all border border-indigo-700 active:scale-95 flex flex-col items-center gap-1"
                >
                  <span className="text-[10px] uppercase tracking-widest opacity-80">Giriş</span>
                  Yönetici
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="hidden md:flex w-80 bg-white border-r border-slate-200 flex-col sticky top-0 h-screen">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-10">
            <div className="bg-indigo-600 w-10 h-10 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <i className="fas fa-location-dot text-white"></i>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Bayi<span className="text-indigo-600">Bölge</span></h1>
          </div>
          
          <nav className="space-y-1.5">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-3 ml-2">Navigasyon</p>
            {role === 'admin' && (
              <button 
                onClick={() => setView('admin')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold ${view === 'admin' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                <i className={`fas fa-chart-line text-lg ${view === 'admin' ? 'text-indigo-600' : 'text-slate-400'}`}></i>
                Merkezi Görünüm
              </button>
            )}
            <button 
              onClick={() => setView('list')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold ${view === 'list' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <i className={`fas fa-list-ul text-lg ${view === 'list' ? 'text-indigo-600' : 'text-slate-400'}`}></i>
              {role === 'admin' ? 'Tüm Kayıtlar' : 'Bölgelerim'}
            </button>
            <button 
              onClick={() => { resetForm(); setView('form'); }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold ${view === 'form' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <i className={`fas fa-plus-circle text-lg ${view === 'form' ? 'text-indigo-600' : 'text-slate-400'}`}></i>
              Bölge Tanımla
            </button>
            {role === 'admin' && (
              <button 
                onClick={runAnalysis}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-semibold ${view === 'analytics' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                <i className={`fas fa-microchip text-lg ${view === 'analytics' ? 'text-indigo-600' : 'text-slate-400'} ${isAnalyzing ? 'animate-pulse' : ''}`}></i>
                Strateji Analizi
              </button>
            )}
          </nav>
        </div>

        <div className="mt-auto p-6 border-t border-slate-100">
          <div className="bg-slate-50 rounded-2xl p-4 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold shadow-md">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-slate-900 truncate uppercase">{userName}</p>
                <p className="text-[10px] font-semibold text-indigo-500 uppercase tracking-wider">{role === 'admin' ? 'Administrator' : 'Bayi Temsilcisi'}</p>
              </div>
            </div>
          </div>
          <button 
            onClick={logout} 
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-rose-500 hover:bg-rose-50 transition-colors"
          >
            <i className="fas fa-power-off"></i>
            Çıkış Yap
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-4 py-8 md:p-12">
        <div className="max-w-5xl mx-auto">
          
          {/* Admin Dashboard */}
          {view === 'admin' && role === 'admin' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight leading-none uppercase">Genel Bakış</h2>
                  <p className="text-slate-500 font-medium">Bayi ağınızın güncel durumunu takip edin.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <input type="file" accept=".json" onChange={handleImport} className="hidden" ref={fileInputRef} />
                  <button 
                    onClick={() => fileInputRef.current?.click()} 
                    className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-all text-sm shadow-sm"
                  >
                    <i className="fas fa-upload text-indigo-500"></i>
                    Dosya Yükle
                  </button>
                  <button 
                    onClick={() => exportToCSV(dealers)} 
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-all text-sm shadow-lg"
                  >
                    <i className="fas fa-download"></i>
                    Veri İndir
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {[
                  { label: "Bayi Sayısı", value: dealers.length, color: "bg-indigo-600", icon: "fa-users" },
                  { label: "Aktif Şehir", value: Array.from(new Set(dealers.map(d => d.city))).length, color: "bg-emerald-500", icon: "fa-map" },
                  { label: "Tanımlı İlçe", value: dealers.reduce((acc, d) => acc + d.selectedDistricts.length, 0), color: "bg-amber-500", icon: "fa-location-crosshairs" }
                ].map((stat, i) => (
                  <div key={i} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 flex items-center justify-between hover:shadow-xl hover:border-indigo-100 transition-all duration-300">
                    <div>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">{stat.label}</p>
                      <p className="text-4xl font-extrabold text-slate-900 leading-tight">{stat.value}</p>
                    </div>
                    <div className={`${stat.color} w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-xl rotate-3 transition-transform`}>
                      <i className={`fas ${stat.icon} text-xl`}></i>
                    </div>
                  </div>
                ))}
              </div>

              {/* NEW: Regions by City Section */}
              <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-10 py-7 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                  <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Tanımlı Bölge Dağılımı (Şehir Bazlı)</h3>
                  <i className="fas fa-map-marked text-slate-300"></i>
                </div>
                <div className="p-10">
                  {Object.keys(cityGroups).length === 0 ? (
                    <p className="text-slate-400 font-medium italic">Henüz tanımlanmış bir bölge bulunmuyor.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {Object.entries(cityGroups).sort().map(([city, cityDealers]) => (
                        <div key={city} className="bg-slate-50 p-6 rounded-3xl border border-slate-100 hover:border-indigo-200 transition-all group">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-extrabold text-slate-900 uppercase tracking-tighter">{city}</h4>
                            <span className="bg-indigo-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{cityDealers.length} Kayıt</span>
                          </div>
                          <div className="space-y-2">
                            {cityDealers.map(d => (
                              <div key={d.id} className="text-xs font-semibold text-slate-600 flex items-start gap-2">
                                <i className="fas fa-store text-indigo-400 mt-0.5"></i>
                                <span className="truncate">{d.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-10 pt-6 border-t border-slate-100 flex justify-center">
                    <button 
                      onClick={() => setView('list')}
                      className="text-indigo-600 font-bold text-sm hover:underline flex items-center gap-2"
                    >
                      Tüm kayıtları detaylı listele <i className="fas fa-arrow-right"></i>
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-10 py-7 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                  <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">Son İşlemler</h3>
                  <i className="fas fa-history text-slate-300"></i>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-50">
                        <th className="px-10 py-4">Temsilci</th>
                        <th className="px-10 py-4">Bayi Ünvanı</th>
                        <th className="px-10 py-4">Operasyon İli</th>
                        <th className="px-10 py-4 text-right">Tarih</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {dealers.slice(-8).reverse().map(d => (
                        <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-10 py-6">
                            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-full uppercase tracking-wider">{d.createdBy}</span>
                          </td>
                          <td className="px-10 py-6 font-bold text-slate-900 uppercase">
                            {d.name}
                          </td>
                          <td className="px-10 py-6">
                            <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-600">{d.city}</span>
                          </td>
                          <td className="px-10 py-6 text-sm text-slate-400 text-right font-medium">
                            {d.createdAt}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* List View */}
          {view === 'list' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
              <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900 tracking-tighter uppercase">
                    {role === 'admin' ? 'Veri Kayıtları' : 'Bölgelerim'}
                  </h2>
                  <p className="text-slate-500 font-medium text-lg mt-1 italic">
                    {role === 'admin' ? 'Tüm kullanıcılar tarafından girilen operasyonel veriler' : 'Kendi operasyon alanlarınızın yönetimi'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {role === 'dealer' && (
                    <button 
                      onClick={() => exportToJSON(filteredDealers)} 
                      className="bg-white border border-slate-200 px-6 py-3 rounded-2xl text-slate-700 font-bold hover:border-indigo-400 transition-all flex items-center gap-2 shadow-sm text-sm"
                    >
                      <i className="fas fa-paper-plane text-indigo-500"></i>
                      Veriyi Gönder
                    </button>
                  )}
                  <button 
                    onClick={() => setView('form')} 
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3.5 rounded-2xl font-bold shadow-xl shadow-indigo-200 transition-all text-sm"
                  >
                    <i className="fas fa-plus mr-2 text-white"></i>
                    Yeni Bölge Ekle
                  </button>
                </div>
              </header>

              {filteredDealers.length === 0 ? (
                <div className="bg-white border-2 border-dashed border-slate-200 rounded-[3rem] p-32 text-center shadow-inner">
                  <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-8 border border-indigo-100">
                    <i className="fas fa-box-open text-indigo-300 text-4xl"></i>
                  </div>
                  <h3 className="text-2xl font-extrabold text-slate-800">Henüz Veri Girişi Yok</h3>
                  <p className="text-slate-400 font-medium mt-3 max-w-sm mx-auto leading-relaxed uppercase tracking-wide">Henüz hiçbir bayi veya bölge tanımlaması yapılmamış. Yeni kayıt ekleyerek başlayabilirsiniz.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {filteredDealers.map((dealer) => (
                    <div key={dealer.id} className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 p-10 flex flex-col md:flex-row md:items-start gap-10 hover:shadow-2xl hover:border-indigo-200 transition-all group relative overflow-hidden">
                      {role === 'admin' && (
                        <div className="absolute top-0 right-0 px-6 py-2 bg-indigo-600 text-[10px] font-bold text-white uppercase tracking-[0.2em] rounded-bl-3xl shadow-lg">
                          USER: {dealer.createdBy}
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-4 mb-6">
                          <h3 className="text-3xl font-extrabold text-slate-900 tracking-tighter leading-none uppercase group-hover:text-indigo-600 transition-colors">{dealer.name}</h3>
                          <span className="px-4 py-1.5 bg-slate-900 text-white rounded-xl text-[11px] font-bold uppercase tracking-[0.2em] shadow-md">{dealer.city}</span>
                        </div>
                        
                        <div className="flex flex-wrap gap-2.5 mb-8">
                          {dealer.selectedDistricts.map(dist => (
                            <span key={dist} className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-2xl text-xs font-bold border border-indigo-100 shadow-sm hover:scale-105 transition-transform">
                              {dist}
                            </span>
                          ))}
                        </div>
                        
                        <div className="flex items-center gap-6 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                          <span className="flex items-center gap-2"><i className="fas fa-calendar text-indigo-500"></i> {dealer.createdAt}</span>
                          {dealer.notes && <span className="flex items-center gap-2 text-amber-500"><i className="fas fa-sticky-note"></i> Not Bırakıldı</span>}
                        </div>
                        
                        {dealer.notes && (
                          <div className="mt-6 p-6 bg-slate-50 rounded-3xl border border-slate-100 text-slate-700 font-medium text-base shadow-inner leading-relaxed">
                            <i className="fas fa-quote-left text-indigo-100 text-3xl mb-2 text-indigo-200"></i>
                            <p className="italic">"{dealer.notes}"</p>
                          </div>
                        )}
                      </div>
                      <div className="flex md:flex-col gap-4">
                        <button 
                          onClick={() => deleteDealer(dealer.id)}
                          className="w-14 h-14 flex items-center justify-center bg-white text-rose-500 border border-slate-200 rounded-2xl hover:bg-rose-600 hover:text-white hover:border-rose-700 transition-all shadow-lg active:scale-90"
                          title="Bu Kaydı Sil"
                        >
                          <i className="fas fa-trash-can text-lg"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Form View */}
          {view === 'form' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-white rounded-[3rem] shadow-2xl border border-slate-200 overflow-hidden">
                <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 px-12 py-10 text-white relative">
                  <div className="absolute top-0 right-0 p-10 opacity-10">
                    <i className="fas fa-map-location text-9xl"></i>
                  </div>
                  <h2 className="text-3xl font-extrabold uppercase tracking-tight">Yeni Bölge Tanımlama</h2>
                  <p className="text-indigo-100 font-medium opacity-90 mt-2 text-lg leading-none">Bayi seçimi yaparak ilçeleri ve yetki alanlarını belirleyin.</p>
                </div>

                <form onSubmit={handleAddDealer} className="p-12 space-y-12">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                    <div className="space-y-10">
                      <div className="space-y-4">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] ml-2">Bayi Seçimi <span className="text-indigo-500 font-extrabold">*</span></label>
                        <div className="relative">
                          <span className="absolute left-5 top-1/2 -translate-y-1/2 text-indigo-500">
                            <i className="fas fa-store"></i>
                          </span>
                          <select 
                            value={dealerName}
                            onChange={(e) => setDealerName(e.target.value)}
                            className="w-full pl-14 pr-10 py-5 rounded-[2rem] border-2 border-slate-200 focus:ring-8 focus:ring-indigo-500/10 focus:border-indigo-600 outline-none transition-all appearance-none bg-white font-bold text-slate-800 text-lg shadow-sm cursor-pointer"
                            required
                          >
                            <option value="">Lütfen Bayi Seçiniz...</option>
                            {PREDEFINED_DEALERS.sort().map((name, i) => (
                              <option key={i} value={name}>{name}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] ml-2">Operasyon Şehri <span className="text-indigo-500 font-extrabold">*</span></label>
                        <div className="relative">
                          <span className="absolute left-5 top-1/2 -translate-y-1/2 text-indigo-500">
                            <i className="fas fa-city"></i>
                          </span>
                          <select 
                            value={activeCity}
                            onChange={(e) => {
                              setActiveCity(e.target.value);
                              setSelectedDistricts([]);
                            }}
                            className="w-full pl-14 pr-10 py-5 rounded-[2rem] border-2 border-slate-200 focus:ring-8 focus:ring-indigo-500/10 focus:border-indigo-600 outline-none appearance-none bg-white font-bold text-slate-800 text-lg shadow-sm cursor-pointer"
                            required
                          >
                            <option value="">Şehir Seçiniz...</option>
                            {TURKEY_CITIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] ml-2">Ek Analiz Notları</label>
                        <textarea 
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Bayi hakkında ek bilgiler, pazar payı notları veya özel talepler..."
                          rows={6}
                          className="w-full px-8 py-6 rounded-[2.5rem] border-2 border-slate-200 focus:ring-8 focus:ring-indigo-500/10 focus:border-indigo-600 outline-none transition-all resize-none font-medium text-slate-700 shadow-inner bg-slate-50/50 placeholder:text-slate-300"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col">
                      <div className="flex items-center justify-between mb-6">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.2em] ml-2">İlçe Seçimi</label>
                        <span className="px-4 py-1.5 bg-indigo-600 text-white rounded-2xl text-[10px] font-bold border-2 border-white shadow-xl animate-pulse uppercase tracking-widest">{selectedDistricts.length} İLÇE AKTİF</span>
                      </div>
                      
                      <div className="flex-1 border-2 border-slate-100 rounded-[3rem] bg-slate-50/30 h-[480px] overflow-y-auto p-8 shadow-inner custom-scrollbar">
                        {!activeCity ? (
                          <div className="h-full flex flex-col items-center justify-center text-slate-400 text-center space-y-6 px-12">
                            <i className="fas fa-location-crosshairs text-7xl opacity-10"></i>
                            <p className="font-bold text-lg leading-relaxed uppercase tracking-tight">İlçe listesini görüntülemek için yukarıdan bir şehir seçimi yapınız.</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {districtsOfCity.map(dist => {
                              const isSelected = selectedDistricts.includes(dist);
                              return (
                                <button
                                  key={dist}
                                  type="button"
                                  onClick={() => toggleDistrict(dist)}
                                  className={`flex items-center justify-between p-5 rounded-2xl text-left transition-all font-bold text-sm border-2 ${
                                    isSelected 
                                    ? 'bg-indigo-600 text-white border-indigo-700 shadow-xl scale-[1.03] ring-8 ring-indigo-500/10' 
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 shadow-sm'
                                  }`}
                                >
                                  <span className="truncate pr-2">{dist}</span>
                                  {isSelected ? (
                                    <i className="fas fa-check-circle text-xl text-white"></i>
                                  ) : (
                                    <div className="w-6 h-6 rounded-full border-2 border-slate-200 bg-white"></div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-end gap-6 pt-10 border-t-2 border-slate-100">
                    <button 
                      type="button"
                      onClick={() => setView('list')}
                      className="w-full sm:w-auto px-12 py-4 rounded-[2rem] font-bold text-slate-500 hover:bg-slate-200 transition-all text-sm uppercase tracking-[0.2em]"
                    >
                      İşlemi İptal Et
                    </button>
                    <button 
                      type="submit"
                      className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white px-20 py-5 rounded-[2rem] font-bold shadow-2xl shadow-indigo-200 transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] text-sm active:scale-95"
                    >
                      <i className="fas fa-save text-xl text-white"></i>
                      Kaydı Tamamla
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Analytics View */}
          {view === 'analytics' && role === 'admin' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-10">
              <header className="flex items-center justify-between">
                <div>
                  <h2 className="text-4xl font-extrabold text-slate-900 tracking-tighter uppercase">AI Akıllı Rapor</h2>
                  <p className="text-slate-500 font-medium text-lg">Gemini Pro ile veri madenciliği ve bölge optimizasyonu</p>
                </div>
                <button onClick={() => setView('admin')} className="bg-white border border-slate-200 px-8 py-3 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-all text-sm shadow-sm uppercase tracking-widest">Geri Dön</button>
              </header>

              <div className="bg-white rounded-[4rem] shadow-2xl border border-slate-200 p-16 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-3 bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-500 animate-pulse"></div>
                {isAnalyzing ? (
                  <div className="py-32 text-center space-y-10">
                    <div className="w-20 h-20 border-8 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mx-auto shadow-2xl"></div>
                    <div>
                      <p className="text-slate-900 font-extrabold text-3xl tracking-tighter uppercase animate-pulse">Analiz Motoru Çalışıyor</p>
                      <p className="text-slate-500 font-medium mt-4 max-w-md mx-auto leading-relaxed text-lg italic uppercase">Gemini AI, dağılım verilerinizi inceleyerek stratejik öneriler hazırlıyor...</p>
                    </div>
                  </div>
                ) : (
                  <div className="prose prose-indigo max-w-none">
                    <div className="whitespace-pre-line text-slate-800 font-medium leading-loose text-xl bg-slate-50/80 p-12 rounded-[3rem] border-2 border-slate-100 shadow-inner font-serif italic text-center">
                      {analysisResult}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </main>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
          border: 3px solid transparent;
          background-clip: padding-box;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #6366f1;
          border: 2px solid transparent;
          background-clip: padding-box;
        }
      `}</style>
    </div>
  );
};

export default App;
