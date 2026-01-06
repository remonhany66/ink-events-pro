import React, { useRef, useState } from 'react';
import { ProductionPlan, Scene } from '../types';
import { Film, Music, Mic, Scissors, Copy, Check, Clock, MapPin, Sparkles, LayoutTemplate, MonitorPlay, Download, Save, Loader2, Share2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface PlanDisplayProps {
  plan: ProductionPlan;
  onSave: () => void;
  onShare: () => boolean;
}

const CopyButton: React.FC<{ text: string; label?: string }> = ({ text, label }) => {
  const [copied, setCopied] = React.useState(false);
  
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button 
      onClick={handleCopy}
      className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-ink-800 hover:bg-ink-700 border border-ink-700 hover:border-ink-gold/50 transition-all text-gray-400 hover:text-ink-gold text-xs font-medium group"
      title="نسخ النص"
    >
      {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
      {label && <span>{label}</span>}
    </button>
  );
};

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string; subtitle?: string }> = ({ icon, title, subtitle }) => (
  <div className="flex items-center gap-3 mb-6 border-b border-ink-800 pb-4">
    <div className="p-2 bg-ink-800 rounded-lg text-ink-gold">
      {icon}
    </div>
    <div>
      <h3 className="text-2xl font-bold text-white leading-none">{title}</h3>
      {subtitle && <p className="text-gray-500 text-sm mt-1">{subtitle}</p>}
    </div>
  </div>
);

const SceneCard: React.FC<{ scene: Scene }> = ({ scene }) => (
  <div className="relative bg-ink-900/60 border border-ink-800 rounded-xl overflow-hidden mb-8 hover:border-ink-600 transition-all duration-300 group shadow-lg break-inside-avoid">
    {/* Top Bar: Number & Timing */}
    <div className="flex justify-between items-center p-4 bg-ink-800/40 border-b border-ink-800">
      <div className="flex items-center gap-3">
        <span className="flex items-center justify-center w-10 h-10 rounded-lg bg-ink-gold text-ink-950 font-black text-lg shadow-[0_0_15px_rgba(212,175,55,0.2)]">
          {scene.scene_number}
        </span>
        <div className="flex flex-col">
          <span className="text-ink-gold text-xs font-bold uppercase tracking-widest">{scene.purpose}</span>
          <span className="text-gray-500 text-xs">المشهد {scene.scene_number}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 px-3 py-1 bg-ink-950 rounded-full border border-ink-800 text-gray-300 font-mono text-sm">
        <Clock size={14} className="text-ink-gold" />
        {scene.duration_seconds}s
      </div>
    </div>

    {/* Content Body */}
    <div className="p-5 md:p-8 space-y-6">
      
      {/* Arabic Description - The Hero Text */}
      <div className="mb-4">
        <h4 className="text-xl md:text-2xl font-bold text-white leading-relaxed">
          {scene.scene_description_ar}
        </h4>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Image Prompt */}
        <div className="bg-black/30 rounded-lg p-5 border border-white/5 hover:border-white/10 transition-colors">
          <div className="flex justify-between items-center mb-3">
            <label className="text-xs text-gray-500 font-bold uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-500/50"></span>
              Image Prompt
            </label>
            <CopyButton text={scene.ai_image_prompt} />
          </div>
          <p className="text-gray-300 text-sm leading-relaxed font-mono opacity-90" dir="ltr">
            {scene.ai_image_prompt}
          </p>
        </div>

        {/* Video Motion Prompt */}
        <div className="bg-black/30 rounded-lg p-5 border border-white/5 hover:border-white/10 transition-colors">
          <div className="flex justify-between items-center mb-3">
            <label className="text-xs text-ink-gold font-bold uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-ink-gold"></span>
              Veo3 Motion
            </label>
            <CopyButton text={scene.ai_video_motion_prompt} />
          </div>
          <p className="text-gray-300 text-sm leading-relaxed font-mono opacity-90" dir="ltr">
            {scene.ai_video_motion_prompt}
          </p>
        </div>
      </div>
    </div>
  </div>
);

export const PlanDisplay: React.FC<PlanDisplayProps> = ({ plan, onSave, onShare }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const handleSaveClick = () => {
    setIsSaving(true);
    onSave();
    // Simulate a small delay for visual feedback
    setTimeout(() => setIsSaving(false), 1000);
  };
  
  const handleShareClick = () => {
    const success = onShare();
    if (success) {
      setIsSharing(true);
      setTimeout(() => setIsSharing(false), 2000);
    }
  };

  const handleExportPDF = async () => {
    if (!contentRef.current) return;
    setIsExporting(true);

    try {
      const element = contentRef.current;
      const originalStyle = element.style.cssText;
      element.style.width = '1200px'; 
      element.style.margin = '0 auto';
      element.style.padding = '40px';
      
      const canvas = await html2canvas(element, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: '#050505',
        logging: false,
        windowWidth: 1200
      });

      element.style.cssText = originalStyle;

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = pdfWidth / imgWidth;
      const totalPdfHeight = imgHeight * ratio;
      
      let heightLeft = totalPdfHeight;
      let position = 0;
      let pageHeight = pdfHeight;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, totalPdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - totalPdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, totalPdfHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`INK_${plan.project.brand}_ProductionPlan.pdf`);
    } catch (error) {
      console.error('PDF Generation Error:', error);
      alert('حدث خطأ أثناء تصدير ملف PDF');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="animate-slide-up space-y-12 pb-32 max-w-5xl mx-auto">
      
      {/* Action Bar */}
      <div className="flex justify-end gap-3 mb-4 sticky top-4 z-50">
         
         <button 
           onClick={handleShareClick}
           className="px-4 py-2 bg-ink-700 text-gray-200 font-medium rounded-lg border border-ink-600 hover:border-ink-gold hover:text-white transition-colors flex items-center gap-2"
           title="نسخ رابط المشروع للمشاركة"
         >
           {isSharing ? <Check size={18} className="text-green-500" /> : <Share2 size={18} />}
           {isSharing ? 'تم نسخ الرابط' : 'مشاركة'}
         </button>

         <button 
           onClick={handleExportPDF}
           disabled={isExporting}
           className="px-6 py-2 bg-ink-gold text-ink-950 font-bold rounded-lg hover:bg-white transition-colors shadow-lg shadow-ink-gold/10 flex items-center gap-2 disabled:opacity-70 disabled:cursor-wait"
         >
           {isExporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
           {isExporting ? 'جاري التصدير...' : 'تصدير PDF'}
         </button>

         <button 
           onClick={handleSaveClick}
           disabled={isSaving}
           className="px-6 py-2 bg-ink-800 text-white font-medium rounded-lg border border-ink-700 hover:border-ink-500 transition-colors flex items-center gap-2 disabled:opacity-70"
         >
           {isSaving ? <Check size={18} className="text-green-500" /> : <Save size={18} />}
           {isSaving ? 'تم الحفظ' : 'حفظ'}
         </button>
      </div>

      {/* Printable Content Area */}
      <div ref={contentRef} className="space-y-12 bg-[#050505] p-4 md:p-8 rounded-none md:rounded-3xl">
        
        {/* 1. Project Overview Hero */}
        <div className="glass-panel rounded-2xl p-8 border border-ink-700/50 relative overflow-hidden break-inside-avoid">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-ink-gold to-transparent opacity-50"></div>
          <div className="relative z-10">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
              <div>
                <h2 className="text-4xl md:text-5xl font-black text-white tracking-tight mb-2">
                  {plan.project.brand}
                </h2>
                <p className="text-ink-gold text-lg font-medium flex items-center gap-2">
                  <Sparkles size={18} />
                  الإنتاج الإبداعي الذكي
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'نوع الحدث', value: plan.project.event_type, icon: <LayoutTemplate size={16} /> },
                { label: 'الموقع', value: plan.project.location, icon: <MapPin size={16} /> },
                { label: 'المدة الزمنية', value: `${plan.project.duration_seconds} ثانية`, icon: <Clock size={16} /> },
                { label: 'عدد المشاهد', value: `${plan.scenes.length} مشهد`, icon: <Film size={16} /> },
              ].map((item, idx) => (
                <div key={idx} className="bg-ink-900/50 p-4 rounded-xl border border-white/5">
                  <div className="text-gray-500 text-xs mb-1 flex items-center gap-2">
                    {item.icon}
                    {item.label}
                  </div>
                  <div className="text-white font-bold text-lg">{item.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 2. Script Section (Full Width) */}
        <section className="bg-ink-900 rounded-2xl p-8 border border-ink-800 shadow-2xl break-inside-avoid">
          <SectionHeader 
            icon={<Mic size={20} />} 
            title="السيناريو المقترح" 
            subtitle="النص الصوتي (Voiceover)" 
          />
          <div className="space-y-6 relative">
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-ink-800 via-ink-700 to-ink-800"></div>
            {plan.script.map((line, i) => (
              <div key={i} className="relative pl-12 pr-4 group">
                <span className="absolute left-[21px] top-4 w-3 h-3 rounded-full bg-ink-950 border-2 border-ink-700 group-hover:border-ink-gold group-hover:bg-ink-gold transition-all z-10"></span>
                <p className="text-xl md:text-3xl text-gray-200 font-bold leading-loose hover:text-white transition-colors py-2">
                  "{line}"
                </p>
              </div>
            ))}
          </div>
          <div className="mt-8 pt-6 border-t border-ink-800 flex justify-end data-exclude-pdf">
              <CopyButton text={plan.script.join('\n')} label="نسخ النص بالكامل" />
          </div>
        </section>

        {/* 3. Scenes Section (Full Width Stack) */}
        <section>
          <div className="mb-8 flex items-center justify-between border-b border-ink-800 pb-4 break-inside-avoid">
            <div className="flex items-center gap-3">
               <div className="p-2 bg-ink-800 rounded-lg text-ink-gold">
                  <MonitorPlay size={20} />
               </div>
               <div>
                  <h2 className="text-3xl font-bold text-white leading-none">التسلسل البصري</h2>
                  <p className="text-gray-400 text-sm mt-1">توزيع المشاهد (Storyboard)</p>
               </div>
            </div>
            <div className="hidden md:flex gap-2">
              <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs border border-blue-500/20">Midjourney</span>
              <span className="px-3 py-1 rounded-full bg-ink-gold/10 text-ink-gold text-xs border border-ink-gold/20">Google Veo3</span>
            </div>
          </div>
          
          <div className="space-y-6">
            {plan.scenes.map((scene) => (
              <SceneCard key={scene.scene_number} scene={scene} />
            ))}
          </div>
        </section>

        {/* 4. Technical Details Grid (Music & Editing) */}
        <div className="grid md:grid-cols-2 gap-8 break-inside-avoid">
          {/* Music Section */}
          <section className="bg-ink-900 rounded-2xl p-6 border border-ink-800 h-full flex flex-col">
              <SectionHeader icon={<Music size={20} />} title="الموسيقى" subtitle="التوجه الصوتي" />
              <div className="bg-ink-950 rounded-lg p-5 border border-ink-800 mb-4 flex-grow relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-2 opacity-5">
                  <Music size={100} />
                </div>
                <p className="text-gray-300 font-mono text-sm leading-relaxed relative z-10" dir="ltr">
                  {plan.music_prompt}
                </p>
              </div>
              <div className="flex justify-end mt-auto data-exclude-pdf">
                <CopyButton text={plan.music_prompt} label="نسخ الوصف الموسيقي" />
              </div>
          </section>

          {/* Editing Notes */}
          <section className="bg-ink-900 rounded-2xl p-6 border border-ink-800 h-full flex flex-col">
              <SectionHeader icon={<Scissors size={20} />} title="ملاحظات المونتاج" subtitle="التوجيهات الفنية" />
              <ul className="space-y-4 flex-grow">
                {plan.editing_notes.map((note, i) => (
                  <li key={i} className="flex gap-4 text-gray-300 bg-ink-950/50 p-3 rounded-lg border border-transparent hover:border-ink-800 transition-colors">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-ink-800 border border-ink-700 flex items-center justify-center text-xs text-ink-gold mt-0.5 font-bold">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed text-sm md:text-base">{note}</span>
                  </li>
                ))}
              </ul>
          </section>
        </div>

      </div>
    </div>
  );
};