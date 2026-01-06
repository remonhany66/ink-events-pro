import React, { useState, useEffect } from 'react';
import { generateProductionPlan } from './services/geminiService';
import { ProductionPlan, UserInput } from './types';
import { PlanDisplay } from './components/PlanDisplay';
import { Sparkles, Loader2, Video, MapPin, Palette, Clock, ArrowRight, Trash2, Calendar, Film, Download } from 'lucide-react';
// @ts-ignore
import LZString from 'lz-string';

type ViewState = 'home' | 'result' | 'history';

// Moved outside App component to prevent input focus loss on re-render
const InputField: React.FC<{
  label: string;
  icon: React.ReactNode;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
}> = ({ label, icon, value, onChange, placeholder }) => (
  <div className="space-y-2 group">
    <label className="text-xs text-gray-500 font-bold uppercase tracking-widest flex items-center gap-2 group-focus-within:text-ink-gold transition-colors">
      {icon}
      {label}
    </label>
    <input 
      type="text" 
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-ink-950 border border-ink-800 rounded-xl px-5 py-4 text-white text-lg focus:border-ink-gold focus:ring-1 focus:ring-ink-gold outline-none transition-all placeholder-ink-700 shadow-inner"
      placeholder={placeholder}
    />
  </div>
);

const App: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentView, setCurrentView] = useState<ViewState>('home');
  const [result, setResult] = useState<ProductionPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  
  // Storage State
  const [savedProjects, setSavedProjects] = useState<ProductionPlan[]>([]);

  const [input, setInput] = useState<UserInput>({
    eventType: 'معرض ثقافي',
    location: 'أبوظبي',
    mood: 'فخم، تراثي، حديث',
    duration: '60'
  });

  // Load from LocalStorage and Check URL for Shared Projects on Mount
  useEffect(() => {
    // 1. Local Storage
    const stored = localStorage.getItem('ink_saved_projects');
    if (stored) {
      try {
        setSavedProjects(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse saved projects");
      }
    }

    // 2. Check URL for shared project
    const params = new URLSearchParams(window.location.search);
    const shareData = params.get('share');
    if (shareData) {
      try {
        const decompressed = LZString.decompressFromEncodedURIComponent(shareData);
        if (decompressed) {
          const loadedPlan = JSON.parse(decompressed);
          setResult(loadedPlan);
          setCurrentView('result');
          // Clean URL without reloading to look cleaner
          window.history.replaceState({}, '', window.location.pathname);
        }
      } catch (e) {
        console.error("Failed to load shared project", e);
        setError("عذراً، رابط المشروع غير صالح أو تالف.");
      }
    }
  }, []);

  // Handle PWA Install Prompt
  useEffect(() => {
    const handler = (e: any) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setProgress(0);
    setResult(null);

    // Simulate progress
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 92) return prev; 
        const increment = Math.random() < 0.3 ? 5 : 2; 
        return Math.min(prev + increment, 92);
      });
    }, 200);

    try {
      const plan = await generateProductionPlan(input);
      
      clearInterval(interval);
      setProgress(100);
      
      setTimeout(() => {
        // Add temporary ID for the session
        const planWithMeta = {
          ...plan,
          id: crypto.randomUUID(),
          createdAt: Date.now()
        };
        setResult(planWithMeta);
        setCurrentView('result');
        setLoading(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 500);

    } catch (err) {
      clearInterval(interval);
      console.error("Error generating plan:", err);
      setError('حدث خطأ أثناء الاتصال بالمعالج الذكي. يرجى المحاولة مرة أخرى.');
      setLoading(false);
    }
  };

  const handleSaveProject = (plan: ProductionPlan) => {
    // 1. Save to Local Storage (History)
    const newSaved = [plan, ...savedProjects];
    setSavedProjects(newSaved);
    localStorage.setItem('ink_saved_projects', JSON.stringify(newSaved));
    
    // 2. Download JSON File (Physical Save)
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(plan, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `INK_${plan.project.brand.replace(/\s+/g, '_')}_${Date.now()}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const handleShareProject = (plan: ProductionPlan) => {
    try {
      const json = JSON.stringify(plan);
      const compressed = LZString.compressToEncodedURIComponent(json);
      const url = `${window.location.origin}${window.location.pathname}?share=${compressed}`;
      
      navigator.clipboard.writeText(url).then(() => {
        // Success handled in button component via state
      });
      return true;
    } catch (e) {
      console.error("Share failed", e);
      return false;
    }
  };

  const handleDeleteProject = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = savedProjects.filter(p => p.id !== id);
    setSavedProjects(filtered);
    localStorage.setItem('ink_saved_projects', JSON.stringify(filtered));
  };

  const handleLoadProject = (plan: ProductionPlan) => {
    setResult(plan);
    setCurrentView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-ink-950 text-white font-sans selection:bg-ink-gold selection:text-black relative">
      
      {/* Cinematic Background Glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[1000px] h-[1000px] bg-ink-gold/5 rounded-full blur-[150px] opacity-40"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[800px] h-[800px] bg-blue-900/10 rounded-full blur-[150px] opacity-40"></div>
      </div>

      <div className="relative z-10 container mx-auto px-6 py-10 max-w-[1400px]">
        
        {/* Navigation / Header */}
        <nav className="flex justify-between items-center mb-16">
          <div className="flex flex-col cursor-pointer" onClick={() => setCurrentView('home')}>
            <h1 className="text-3xl md:text-4xl font-black tracking-tighter text-white">
              INK <span className="text-ink-gold">EVENTS</span>
            </h1>
            <p className="text-gray-500 text-xs tracking-[0.2em] uppercase mt-1 font-medium">AI Director System v2.0</p>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-400">
             
             {installPrompt && (
               <button 
                 onClick={handleInstallApp}
                 className="flex items-center gap-2 px-4 py-2 bg-ink-gold text-ink-950 rounded-lg hover:bg-white transition-colors font-bold animate-pulse"
               >
                 <Download size={16} />
                 تثبيت التطبيق
               </button>
             )}

             <span 
               onClick={() => setCurrentView('history')}
               className={`cursor-pointer transition-colors ${currentView === 'history' ? 'text-ink-gold' : 'hover:text-white'}`}
             >
               المشاريع السابقة ({savedProjects.length})
             </span>
             <span className="hover:text-white cursor-pointer transition-colors">الإعدادات</span>
             <div className="w-10 h-10 rounded-full bg-ink-800 border border-ink-700 flex items-center justify-center text-ink-gold font-bold">
               INK
             </div>
          </div>
        </nav>

        {/* Dynamic Content Area */}
        <div className="transition-all duration-700 ease-in-out">
          
          {/* VIEW: HOME (INPUT) */}
          {currentView === 'home' && (
            <div className="min-h-[60vh] flex flex-col justify-center items-center animate-fade-in">
              <div className="text-center mb-10 max-w-2xl mx-auto">
                <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
                  خطط لحدثك القادم <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-ink-gold to-yellow-200">
                    بدقة سينمائية
                  </span>
                </h2>
                <p className="text-gray-400 text-lg">
                  قم بتوليد سيناريو كامل، وصف مشاهد، وتوجيهات بصرية وموسيقية في ثوانٍ.
                </p>
              </div>

              <div className="bg-ink-900/80 backdrop-blur-xl border border-ink-800/60 p-8 md:p-10 rounded-3xl shadow-2xl max-w-5xl w-full">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
                  <InputField 
                    label="نوع الحدث" 
                    icon={<Video size={14} />}
                    value={input.eventType} 
                    onChange={(v) => setInput({...input, eventType: v})}
                    placeholder="مهرجان، مؤتمر، معرض..."
                  />
                  <InputField 
                    label="الموقع" 
                    icon={<MapPin size={14} />}
                    value={input.location} 
                    onChange={(v) => setInput({...input, location: v})}
                  />
                  <InputField 
                    label="المزاج العام" 
                    icon={<Palette size={14} />}
                    value={input.mood} 
                    onChange={(v) => setInput({...input, mood: v})}
                    placeholder="فخم، حيوي، رسمي..."
                  />
                  <div className="space-y-2">
                    <label className="text-xs text-gray-500 font-bold uppercase tracking-widest flex items-center gap-2">
                      <Clock size={14} />
                      المدة الزمنية
                    </label>
                    <div className="grid grid-cols-2 gap-4 h-[60px]">
                      {['30', '60'].map((d) => (
                        <button 
                          key={d}
                          onClick={() => setInput({...input, duration: d as '30' | '60'})}
                          className={`rounded-xl border transition-all font-bold text-lg ${
                            input.duration === d 
                            ? 'bg-ink-gold text-ink-950 border-ink-gold shadow-[0_0_15px_rgba(212,175,55,0.3)]' 
                            : 'bg-ink-950 border-ink-800 text-gray-500 hover:border-ink-700 hover:text-gray-300'
                          }`}
                        >
                          {d} ثانية
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button 
                  onClick={handleGenerate}
                  disabled={loading}
                  className="w-full group relative overflow-hidden bg-white text-black hover:bg-ink-gold transition-colors duration-300 py-5 rounded-xl font-black text-xl shadow-lg disabled:opacity-80 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex flex-col items-center justify-center gap-2">
                       <span className="flex items-center gap-3">
                         <Loader2 className="animate-spin" />
                         جاري المعالجة الذكية... {Math.round(progress)}%
                       </span>
                    </div>
                  ) : (
                    <span className="flex items-center justify-center gap-3">
                      <Sparkles className="text-ink-gold group-hover:text-black transition-colors" />
                      إنشاء الخطة الكاملة
                    </span>
                  )}
                  {/* Progress Line */}
                  {loading && (
                    <div className="absolute bottom-0 left-0 h-1.5 bg-ink-gold transition-all duration-300 ease-linear" style={{ width: `${progress}%` }}></div>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* VIEW: RESULT */}
          {currentView === 'result' && result && (
            <div className="animate-fade-in">
              <div className="flex justify-between items-center mb-8">
                 <button 
                   onClick={() => setCurrentView('home')}
                   className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
                 >
                   <ArrowRight size={18} />
                   مشروع جديد
                 </button>
                 <button 
                   onClick={() => setCurrentView('history')}
                   className="flex items-center gap-2 text-ink-gold hover:text-white transition-colors text-sm"
                 >
                   عرض الأرشيف
                 </button>
              </div>
              <PlanDisplay 
                plan={result} 
                onSave={() => handleSaveProject(result)}
                onShare={() => handleShareProject(result)}
              />
            </div>
          )}

          {/* VIEW: HISTORY */}
          {currentView === 'history' && (
            <div className="animate-fade-in max-w-6xl mx-auto">
              <div className="flex justify-between items-end mb-10 border-b border-ink-800 pb-6">
                <div>
                  <h2 className="text-3xl font-bold text-white mb-2">المشاريع السابقة</h2>
                  <p className="text-gray-400">أرشيف الخطط الإنتاجية المحفوظة</p>
                </div>
                <button 
                   onClick={() => setCurrentView('home')}
                   className="flex items-center gap-2 px-4 py-2 bg-ink-800 hover:bg-ink-700 rounded-lg text-sm transition-colors"
                 >
                   + مشروع جديد
                 </button>
              </div>

              {savedProjects.length === 0 ? (
                <div className="text-center py-20 bg-ink-900/30 rounded-2xl border border-ink-800 border-dashed">
                  <Film size={48} className="mx-auto text-ink-800 mb-4" />
                  <p className="text-gray-500 text-lg">لا توجد مشاريع محفوظة حتى الآن.</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {savedProjects.map((project, idx) => (
                    <div 
                      key={project.id || idx}
                      onClick={() => handleLoadProject(project)}
                      className="bg-ink-900 border border-ink-800 hover:border-ink-gold/50 hover:bg-ink-800 transition-all cursor-pointer rounded-xl overflow-hidden group relative"
                    >
                      <div className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <span className="px-3 py-1 bg-ink-950 text-ink-gold text-xs font-bold rounded-full border border-ink-800">
                             {project.project.event_type}
                          </span>
                          <button 
                            onClick={(e) => handleDeleteProject(project.id!, e)}
                            className="text-gray-600 hover:text-red-500 transition-colors p-1"
                            title="حذف"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        
                        <h3 className="text-xl font-bold text-white mb-2 group-hover:text-ink-gold transition-colors">
                          {project.project.brand || "بدون عنوان"}
                        </h3>
                        
                        <div className="space-y-2 text-sm text-gray-500 mt-4">
                          <div className="flex items-center gap-2">
                            <MapPin size={14} />
                            {project.project.location}
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock size={14} />
                            {project.project.duration_seconds} ثانية • {project.scenes.length} مشهد
                          </div>
                          {project.createdAt && (
                            <div className="flex items-center gap-2 pt-2 border-t border-ink-800 mt-3">
                              <Calendar size={14} />
                              {new Date(project.createdAt).toLocaleDateString('ar-AE')}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="h-1 w-full bg-ink-gold scale-x-0 group-hover:scale-x-100 transition-transform origin-left"></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="max-w-xl mx-auto mt-8 bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-xl text-center backdrop-blur-sm">
              {error}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default App;