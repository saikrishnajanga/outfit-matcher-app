import { useState, useEffect } from 'react';
import { Sparkles, History, ShoppingBag, ArrowRight, CheckCircle2, AlertCircle, RefreshCw, Bookmark, BookmarkCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ImageUpload } from './components/ImageUpload';
import { SkinTonePicker } from './components/SkinTonePicker';
import { analyzeOutfit, generateOutfitVisual, OutfitAnalysis, OccasionType } from './lib/gemini';

interface SavedCombo {
  id: string;
  top: string;
  bottom: string;
  analysis: OutfitAnalysis;
  visuals: string[];
  date: number;
}

export default function App() {
  const [topImage, setTopImage] = useState<string | null>(null);
  const [bottomImage, setBottomImage] = useState<string | null>(null);
  const [skinTone, setSkinTone] = useState('medium');
  const [occasion, setOccasion] = useState<OccasionType>('casual');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [result, setResult] = useState<OutfitAnalysis | null>(null);
  const [visuals, setVisuals] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<SavedCombo[]>([]);
  const [showGallery, setShowGallery] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('luxefit_favorites');
    if (saved) setFavorites(JSON.parse(saved));
  }, []);

  const handleAnalyze = async () => {
    if (!topImage || !bottomImage) return;

    setIsLoading(true);
    setLoadingStep('Analyzing fabrics & colors...');
    setResult(null);
    setVisuals([]);

    try {
      const analysis = await analyzeOutfit(topImage, bottomImage, skinTone, occasion);
      setResult(analysis);
      
      setLoadingStep('Generating visual previews...');
      // Generate 2 angles to satisfy user "different angles" requirement
      const anglePrompts = [
        `${analysis.visualPrompt}, full body, looking at camera`,
        `${analysis.visualPrompt}, side view, walking pose`
      ];

      const imgUrls = await Promise.all(anglePrompts.map(p => generateOutfitVisual(p)));
      setVisuals(imgUrls);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
      setLoadingStep('');
    }
  };

  const handleSave = () => {
    if (!result || visuals.length === 0) return;
    
    const newSave: SavedCombo = {
      id: crypto.randomUUID(),
      top: topImage!,
      bottom: bottomImage!,
      analysis: result,
      visuals: visuals,
      date: Date.now(),
    };

    try {
      const updated = [newSave, ...favorites].slice(0, 20); // Keep only last 20 to prevent quota issues
      setFavorites(updated);
      localStorage.setItem('luxefit_favorites', JSON.stringify(updated));
    } catch (error) {
      console.error("Failed to save to local storage (likely quota exceeded):", error);
      alert("Unable to save combination. Storage limit reached.");
    }
  };

  const isFavorite = result && favorites.some(f => f.top === topImage && f.bottom === bottomImage);

  return (
    <div className="min-h-screen bg-bg text-ink selection:bg-gold selection:text-black">
      {/* Navbar - Visto AI Inspired */}
      <nav className="border-b border-white/10 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gold rounded-full flex items-center justify-center">
              <span className="text-black font-bold text-xs">L</span>
            </div>
            <h1 className="text-xl font-medium tracking-[0.2em] uppercase text-white">LuxeFit <span className="text-gold">AI</span></h1>
          </div>
          <nav className="hidden md:flex gap-10 text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">
            <button 
              onClick={() => setShowGallery(false)}
              className={`pb-1 transition-colors ${!showGallery ? 'text-white border-b border-gold' : 'hover:text-white'}`}
            >
              Style Engine
            </button>
            <button 
              onClick={() => setShowGallery(true)}
              className={`pb-1 transition-colors ${showGallery ? 'text-white border-b border-gold' : 'hover:text-white'}`}
            >
              Saved Wardrobe
            </button>
          </nav>
          <div className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center">
            <div className={`w-2 h-2 rounded-full ${isLoading ? 'bg-amber-500 animate-pulse' : 'bg-green-400'}`}></div>
          </div>
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto min-h-[calc(100-5rem)] flex flex-col lg:flex-row">
        <AnimatePresence mode="wait">
          {!showGallery ? (
            <motion.div 
              key="designer"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col lg:flex-row"
            >
              {/* Left Sidebar: Controls */}
              <aside className="w-full lg:w-96 bg-card p-10 border-r border-white/5 flex flex-col gap-10">
                <section>
                  <h3 className="label-caps">01. Source Material</h3>
                  <div className="space-y-4">
                    <ImageUpload label="Top / Shirt" image={topImage} onImageChange={setTopImage} />
                    <ImageUpload label="Bottom / Trouser" image={bottomImage} onImageChange={setBottomImage} />
                  </div>
                </section>

                <section>
                  <h3 className="label-caps">02. User Context</h3>
                  <div className="space-y-8">
                    <SkinTonePicker selected={skinTone} onChange={setSkinTone} />
                    <div className="space-y-3">
                      <span className="label-caps">Occasion Type</span>
                      <div className="grid grid-cols-2 gap-2">
                        {(['casual', 'party', 'formal', 'business', 'date', 'brunch'] as const).map((o) => (
                          <button
                            key={o}
                            onClick={() => setOccasion(o as OccasionType)}
                            className={`py-3 text-[9px] font-bold uppercase tracking-[0.15em] border transition-luxury rounded ${
                              occasion === o ? 'bg-gold text-black border-gold shadow-lg shadow-gold/10' : 'border-white/10 hover:bg-white/5 text-gray-400'
                            }`}
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>

                <button
                  disabled={!topImage || !bottomImage || isLoading}
                  onClick={handleAnalyze}
                  className="w-full bg-white text-black py-4 mt-auto font-bold text-xs uppercase tracking-widest rounded shadow-2xl shadow-gold/20 hover:bg-gold transition-luxury disabled:opacity-30 disabled:grayscale flex items-center justify-center gap-3 group"
                >
                  {isLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  )}
                  <span>{isLoading ? (loadingStep || 'Processing') : 'Generate Ensemble'}</span>
                </button>
              </aside>

              {/* Right: Visualization & Analysis */}
              <section className="flex-1 p-8 lg:p-14 bg-bg flex flex-col overflow-y-auto">
                <AnimatePresence mode="wait">
                  {result ? (
                    <motion.div
                      key="result-view"
                      initial={{ opacity: 0, y: 30 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-12"
                    >
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                        <div className="space-y-3">
                          <h2 className="serif text-4xl lg:text-6xl font-light italic text-white tracking-tight">The Modern Sophisticate</h2>
                          <p className="text-[10px] text-gray-500 tracking-[0.3em] font-bold uppercase">
                            COMPOSITION ID: #VST-{Math.floor(Math.random()*9000)+1000} • HARMONY: {result.matchScore}%
                          </p>
                        </div>
                        <div className="flex gap-3">
                          <button 
                            onClick={handleSave}
                            className={`p-4 border border-white/10 rounded-lg transition-luxury ${
                              isFavorite ? 'bg-gold/10 text-gold border-gold/30' : 'hover:bg-white/5 text-gray-400'
                            }`}
                          >
                            <Bookmark className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>

                      {/* Main Render Grid */}
                      <div className="grid grid-cols-12 gap-8 lg:h-[600px] items-stretch">
                        {/* Primary Angle */}
                        <div className="col-span-12 lg:col-span-8 luxury-card overflow-hidden relative group">
                          {visuals[0] ? (
                            <img src={visuals[0]} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000" />
                          ) : (
                            <div className="w-full h-full bg-white/5 animate-pulse flex items-center justify-center">
                              <span className="label-caps opacity-30">Generating Primary View</span>
                            </div>
                          )}
                          <div className="absolute bottom-10 left-10">
                            <span className="px-4 py-1.5 bg-gold/20 text-gold text-[10px] font-bold rounded-full border border-gold/30 backdrop-blur-md uppercase tracking-widest">
                              Angle A: Front Profile
                            </span>
                          </div>
                        </div>

                        {/* Side Panels */}
                        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
                          <div className="flex-1 flex flex-col gap-6">
                            <div className="flex-1 luxury-card overflow-hidden relative group">
                              {visuals[1] ? (
                                <img src={visuals[1]} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-1000" />
                              ) : (
                                <div className="w-full h-full bg-white/5 animate-pulse" />
                              )}
                              <div className="absolute bottom-4 left-4">
                                <span className="px-3 py-1 bg-white/10 text-white/60 text-[8px] font-bold rounded-full border border-white/10 backdrop-blur-sm uppercase tracking-widest">
                                  Angle B: Action Profile
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          {/* AI Recs Block */}
                          <div className="p-8 bg-gold/5 border border-gold/20 rounded-xl space-y-6">
                            <h4 className="text-[10px] font-bold text-gold uppercase tracking-[0.2em]">AI Insights</h4>
                            <p className="text-xs text-gray-400 leading-relaxed italic">"{result.styleAdvice}"</p>
                            <ul className="space-y-3">
                              {result.suggestedAccessories.map(acc => (
                                <li key={acc} className="flex items-center gap-3 text-[11px] text-gray-300 font-medium">
                                  <span className="w-1.5 h-1.5 bg-gold rounded-full"></span>
                                  {acc}
                                </li>
                              ))}
                            </ul>

                            <div className="pt-4 border-t border-gold/10">
                              <h5 className="text-[9px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-4">Complementary Palette</h5>
                              <div className="flex gap-2">
                                {result.complementaryPalette.map((color, idx) => (
                                  <div key={idx} className="group relative flex-1 aspect-square rounded-sm border border-white/5 cursor-help" style={{ backgroundColor: color }}>
                                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                      <span className="text-[8px] font-bold text-white tracking-widest">{color}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Analysis Text */}
                      <div className="max-w-3xl">
                        <p className="text-gray-400 font-light leading-relaxed text-sm lg:text-base border-l border-gold/30 pl-8 italic">
                          {result.explanation}
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div 
                      key="empty-state"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex-1 flex flex-col items-center justify-center text-center space-y-8 py-20"
                    >
                      <div className="w-24 h-24 border-2 border-white/5 rounded-full flex items-center justify-center">
                        <ShoppingBag className="w-10 h-10 text-white/10" />
                      </div>
                      <div className="space-y-4 max-w-md">
                        <h2 className="serif text-4xl font-light italic text-white/40">Awakening the <span className="italic">Design Engine</span></h2>
                        <p className="text-[10px] uppercase font-bold text-gray-500 tracking-[0.3em] leading-relaxed">
                          Please select your source material from the side panel to begin the digital curation process.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Footer Micro Stats */}
                <footer className="mt-auto pt-10 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between text-[10px] tracking-[0.2em] font-bold text-gray-600 gap-6">
                  <div className="flex gap-10 uppercase">
                    <span className="flex items-center gap-2"><div className="w-1 h-1 bg-gold rounded-full"></div> HUE ACCURACY: 98%</span>
                    <span className="flex items-center gap-2 text-gold"><div className="w-1 h-1 bg-gold rounded-full"></div> ENGINE STATUS: READY</span>
                  </div>
                  <div className="uppercase text-white/20">LuxeFit AI Engine v2.4.0</div>
                </footer>
              </section>
            </motion.div>
          ) : (
            <motion.div 
              key="gallery"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 p-10 space-y-12"
            >
              <div className="flex justify-between items-end">
                <h2 className="serif text-5xl italic font-light">Saved Wardrobe</h2>
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-[0.3em]">{favorites.length} Archival Items</span>
              </div>
              
              {favorites.length === 0 ? (
                <div className="py-40 text-center space-y-4 border rounded-xl border-white/5 bg-white/5">
                  <History className="w-12 h-12 mx-auto text-white/10" />
                  <p className="text-gray-500 text-xs uppercase tracking-widest font-bold">The archives are currently empty.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                  {favorites.map((fav) => (
                    <div key={fav.id} className="luxury-card group overflow-hidden border-white/5 hover:border-gold/30 transition-luxury">
                      <div className="relative aspect-[3/4] overflow-hidden">
                        <img src={fav.visuals[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                        <div className="absolute inset-0 bg-gradient-to-t from-bg via-transparent opacity-0 group-hover:opacity-100 transition-opacity p-6 flex flex-col justify-end">
                          <p className="text-xs text-gold font-bold italic mb-2 tracking-wide">"{fav.analysis.styleAdvice}"</p>
                        </div>
                        <div className="absolute top-4 right-4 bg-gold px-2 py-1 rounded text-[8px] font-black text-black">
                          {fav.analysis.matchScore}% SYNC
                        </div>
                      </div>
                      <div className="p-6 flex items-center justify-between">
                        <div className="flex -space-x-4">
                          <img src={fav.top} className="w-10 h-10 object-cover rounded-full border-2 border-bg ring-1 ring-white/5" />
                          <img src={fav.bottom} className="w-10 h-10 object-cover rounded-full border-2 border-bg ring-1 ring-white/5" />
                        </div>
                        <span className="text-[8px] text-gray-600 font-bold uppercase tracking-widest">{new Date(fav.date).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}


