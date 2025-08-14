"use client";
// Multi-step capture flow: upload photos → set constraints → review → generate
import { useDetect, useGenerate, useProfile } from "../../lib/hooks";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { StickyHeader } from "../../components/StickyHeader";
import { Snowflake, Settings, Utensils, Clock, AlertTriangle, Check } from "lucide-react";

type Step = 'photos' | 'confirm' | 'preferences' | 'review' | 'loading' | 'detecting';

export default function CapturePage() {
  const [currentStep, setCurrentStep] = useState<Step>('photos');
  const [fridge, setFridge] = useState<File | undefined>();
  const [pantry, setPantry] = useState<File | undefined>();
  const [freezer, setFreezer] = useState<File | undefined>();
  const [servings, setServings] = useState(4);
  const [cookCap, setCookCap] = useState(30);
  const [diet, setDiet] = useState<string[]>([]);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [useDefaultParams, setUseDefaultParams] = useState(true);
  const [showCamera, setShowCamera] = useState<string | null>(null);
  const [staplesAssumed, setStaplesAssumed] = useState<string[]>([]);
  const [confirmedIngredients, setConfirmedIngredients] = useState<Array<{
    ingredient_id: string;
    display_name?: string;
    confidence: number;
    source_category: "fridge" | "pantry" | "freezer";
    quantity_estimate?: string;
    included: boolean;
  }>>([]);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [loadingStartMs, setLoadingStartMs] = useState<number | null>(null);
  const [loadingProgress, setLoadingProgress] = useState(0);

  function parseFraction(value: string): number | null {
    if (!value) return null;
    if (value.includes('/')) {
      const [num, den] = value.split('/').map(Number);
      if (!isNaN(num) && !isNaN(den) && den !== 0) return num / den;
      return null;
    }
    const n = Number(value);
    return isNaN(n) ? null : n;
  }

  function pluralize(word: string, count: number): string {
    const lower = (word || '').trim().toLowerCase();
    if (count === 1) return lower;
    if (lower.endsWith('s')) return lower;
    if (lower.endsWith('y')) return lower.slice(0, -1) + 'ies';
    if (lower.endsWith('ch') || lower.endsWith('sh') || lower.endsWith('x')) return lower + 'es';
    if (lower === 'lb') return 'lbs';
    return lower + 's';
  }

  function getQuantityOptions(ing: { quantity_estimate?: string; display_name?: string }) {
    const estimate = (ing.quantity_estimate || '').trim();
    if (!estimate) {
      return [
        '',
        'a pinch',
        'to taste',
        '1 pc',
        '2 pcs',
        '3 pcs',
        '4 pcs',
        '5 pcs',
      ];
    }
    const m = estimate.match(/^\s*(\d+(?:\/\d+)?)\s*(.+)?$/i);
    if (!m) {
      return ['', estimate, 'a pinch', 'to taste'];
    }
    const amount = parseFraction(m[1] || '');
    const unitRaw = (m[2] || '').trim().toLowerCase();
    if (unitRaw.startsWith('dozen')) {
      const noun = unitRaw.replace(/^dozen\s*/, '').trim();
      const baseNoun = noun || (ing.display_name ? ing.display_name.toLowerCase() : 'item');
      const max = 6;
      const opts: string[] = [''];
      for (let i = 1; i <= max; i++) {
        const label = `${i} dozen ${pluralize(baseNoun, i)}`.trim();
        opts.push(label);
      }
      return opts;
    }
    const massUnits = ['g', 'kg', 'oz', 'lb', 'lbs'];
    const volumeUnits = ['ml', 'l', 'tsp', 'tbsp', 'cup', 'cups'];
    const countUnits = ['pc', 'pcs', 'piece', 'pieces'];
    if (massUnits.includes(unitRaw) && amount) {
      const multipliers = [1, 2, 3, 4, 5];
      return [''].concat(multipliers.map(mul => `${Math.round(amount * mul * 100) / 100} ${unitRaw}`));
    }
    if (volumeUnits.includes(unitRaw) && amount) {
      const multipliers = [1, 2, 3, 4, 5];
      return [''].concat(
        multipliers.map(mul => {
          const qty = Math.round((amount as number) * mul * 100) / 100;
          const u = unitRaw === 'cup' || unitRaw === 'cups' ? (qty === 1 ? 'cup' : 'cups') : unitRaw;
          return `${qty} ${u}`;
        })
      );
    }
    if ((countUnits.includes(unitRaw) || unitRaw === '') && amount) {
      const max = 10;
      const opts: string[] = [''];
      for (let i = 1; i <= max; i++) {
        const u = unitRaw ? (i === 1 ? (unitRaw === 'pcs' ? 'pc' : unitRaw) : (unitRaw === 'pc' ? 'pcs' : pluralize(unitRaw, i))) : 'pcs';
        opts.push(`${i} ${u}`);
      }
      return opts;
    }
    if (amount) {
      const baseUnit = unitRaw;
      const max = 5;
      const opts: string[] = [''];
      for (let i = 1; i <= max; i++) {
        const u = i === 1 ? baseUnit : pluralize(baseUnit, i);
        const qty = Math.round((amount as number) * i * 100) / 100;
        opts.push(`${qty} ${u}`.trim());
      }
      return opts;
    }
    return ['', estimate, 'a pinch', 'to taste'];
  }
  
  const { data: profile, isLoading: isLoadingProfile } = useProfile();
  const detect = useDetect();
  const generate = useGenerate();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const steps: { key: Step; label: string; description: string }[] = [
    { key: 'photos', label: 'Photos', description: 'Take food photos' },
    { key: 'confirm', label: 'Confirm', description: 'Edit and confirm' },
    { key: 'preferences', label: 'Preferences', description: 'Set meal preferences' },
    { key: 'review', label: 'Review', description: 'Review & generate' }
  ];

  const loadingMessages = [
    'Gathering your ingredients…',
    'Designing balanced meals…',
    'Optimizing cook times…',
    'Checking dietary preferences…',
    'Finalizing your plan…'
  ];
  const detectingMessages = [
    'Analyzing your photos…',
    'Finding ingredients in each image…',
    'Matching to our pantry index…',
    'Estimating quantities…',
    'Preparing confirmation list…'
  ];

  useEffect(() => {
    if (currentStep !== 'loading' && currentStep !== 'detecting') return;
    setLoadingStartMs(Date.now());
    setLoadingMessageIndex(0);
    setLoadingProgress(0);
    const total = currentStep === 'detecting' ? detectingMessages.length : loadingMessages.length;
    const msgInterval = setInterval(() => {
      setLoadingMessageIndex((i) => (i + 1) % total);
    }, 1600);
    const progInterval = setInterval(() => {
      setLoadingProgress((p) => {
        const next = p + Math.random() * 7 + 3; // move 3-10% per tick
        return next >= 95 ? 95 : next;
      });
    }, 800);
    return () => {
      clearInterval(msgInterval);
      clearInterval(progInterval);
    };
  }, [currentStep]);

  // Load user preferences from profile and set as defaults
  useEffect(() => {
    if (profile) {
      console.log("Profile data loaded in Capture:", profile);
      
      setServings(profile.servings || 4);
      setCookCap(profile.cookTimeCapMin || 30);
      setDiet(profile.diet || []);
      setAllergens(profile.allergensBlocked || []);
      
      if (useDefaultParams) {
        console.log("Updating UI with latest profile values:", {
          servings: profile.servings || 4,
          cookTimeCap: profile.cookTimeCapMin || 30,
          diet: profile.diet || [],
          allergens: profile.allergensBlocked || []
        });
      }
    }
  }, [profile, useDefaultParams]);

  // Monitor file state changes for debugging
  useEffect(() => {
    console.log('📸 File state changed:', {
      fridge: fridge ? {
        name: fridge.name,
        size: fridge.size,
        type: fridge.type,
        isFile: fridge instanceof File
      } : null,
      pantry: pantry ? {
        name: pantry.name,
        size: pantry.size,
        type: pantry.type,
        isFile: pantry instanceof File
      } : null,
      freezer: freezer ? {
        name: freezer.name,
        size: freezer.size,
        type: freezer.type,
        isFile: freezer instanceof File
      } : null
    });
  }, [fridge, pantry, freezer]);

  // Clear any existing files on component mount to prevent conflicts
  useEffect(() => {
    console.log('🧹 Clearing any existing file state on component mount');
    setFridge(undefined);
    setPantry(undefined);
    setFreezer(undefined);
  }, []);

  // Handle switch toggle
  const handleSwitchChange = (checked: boolean) => {
    setUseDefaultParams(checked);
    
    if (checked && profile) {
      console.log("Switching to profile defaults:", profile);
      setServings(profile.servings || 4);
      setCookCap(profile.cookTimeCapMin || 30);
      setDiet(profile.diet || []);
      setAllergens(profile.allergensBlocked || []);
    }
  };

  // Handle photo capture
  const handlePhotoCapture = (category: string) => {
    setShowCamera(category);
  };

  // Handle file selection
  const handleFileSelect = (category: string, file: File) => {
    console.log(`📸 File selected for ${category}:`, {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: new Date(file.lastModified).toISOString(),
      isFile: file instanceof File,
      constructor: file.constructor.name
    });
    
    switch (category) {
      case 'fridge':
        console.log('🥶 Setting fridge file:', file.name);
        setFridge(file);
        break;
      case 'pantry':
        console.log('🥫 Setting pantry file:', file.name);
        setPantry(file);
        break;
      case 'freezer':
        console.log('🧊 Setting freezer file:', file.name);
        setFreezer(file);
        break;
    }
    setShowCamera(null);
  };

  // Navigation functions
  const goToNextStep = async () => {
    if (currentStep === 'photos') {
      if (fridge || pantry || freezer) {
        // Show detecting loading screen then run detection, then go to confirm step
        setCurrentStep('detecting');
        console.log('🔍 Starting ingredient detection before confirm step...');
        try {
          const det = await detect.mutateAsync({ fridge, pantry, freezer });
          console.log('🔍 Detection results:', det);
          const items = Array.isArray(det?.detected) ? det.detected : [];
          const mapped = items.map((it: any) => ({
            ingredient_id: it.ingredient_id,
            display_name: it.display_name,
            confidence: it.confidence,
            source_category: it.source_category,
            quantity_estimate: it.quantity_estimate || '',
            included: true,
          }));
          setConfirmedIngredients(mapped);
          setStaplesAssumed(Array.isArray(det?.staples_assumed) ? det.staples_assumed : []);
          setCurrentStep('confirm');
        } catch (e) {
          console.error('❌ Detection failed:', e);
          setCurrentStep('photos');
        }
      }
    } else if (currentStep === 'confirm') {
      setCurrentStep('preferences');
    } else if (currentStep === 'preferences') {
      setCurrentStep('review');
    }
  };

  const goToPreviousStep = () => {
    if (currentStep === 'confirm') {
      setCurrentStep('photos');
    } else if (currentStep === 'preferences') {
      setCurrentStep('confirm');
    } else if (currentStep === 'review') {
      setCurrentStep('preferences');
    }
  };

  const canProceed = () => {
    if (currentStep === 'photos') {
      return fridge || pantry || freezer;
    }
    if (currentStep === 'confirm') {
      return confirmedIngredients.length >= 0; // allow zero detected too
    }
    return true;
  };

  // Calls /capture/detect then /projects with constraints and method whitelist
  async function onSubmit() {
    console.log('🍽️ Starting meal plan generation...');
    setCurrentStep('loading');
    setLoadingStartMs(Date.now());
    const selected = confirmedIngredients.filter(i => i.included).map(({ included, ...rest }) => rest);
    try {
      const res = await generate.mutateAsync({
        constraints: { cook_time_cap_min: cookCap, servings, diet, allergens_blocked: allergens },
        detected: selected,
        staples_assumed: staplesAssumed,
        method_whitelist: ["stir_fry","sheet_pan","tacos_wraps","bowls","pasta","soups","salads","egg_based"],
      });
      console.log('✅ Meal plan generation completed successfully!', res);
      router.push("/");
    } catch (e) {
      console.error('❌ Generation failed:', e);
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 'photos':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Food Photos</h2>
              <CategoryTiles 
                setFridge={setFridge} 
                setPantry={setPantry} 
                setFreezer={setFreezer} 
                fridge={fridge} 
                pantry={pantry} 
                freezer={freezer}
                onPhotoCapture={handlePhotoCapture}
              />
            </div>
          </div>
        );
      
      case 'confirm':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900 mb-1">Confirm Ingredients</h2>
              <p className="text-sm text-slate-600 mb-4">Review detected ingredients and adjust quantities. Uncheck any that you want to exclude.</p>
              <div className="divide-y divide-slate-100">
                {confirmedIngredients.length === 0 && (
                  <div className="text-slate-500 text-sm py-4">No ingredients detected. You can still proceed with preferences.</div>
                )}
                {confirmedIngredients.map((ing, idx) => (
                  <div key={ing.ingredient_id + '-' + idx} className="py-2.5">
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                      <div className="md:col-span-2 min-w-0">
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            className="h-5 w-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                            checked={ing.included}
                            onChange={(e) => {
                              const next = [...confirmedIngredients];
                              next[idx] = { ...ing, included: e.target.checked };
                              setConfirmedIngredients(next);
                            }}
                          />
                          <span className="font-medium text-slate-800 truncate text-sm md:text-base">{ing.display_name || ing.ingredient_id}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full border ${
                            ing.source_category === 'fridge' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                            ing.source_category === 'pantry' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                            'bg-cyan-50 text-cyan-700 border-cyan-200'
                          }`}>
                            {ing.source_category}
                          </span>
                        </div>
                      </div>
                      <div className="md:col-span-1 md:flex md:justify-end md:items-center">
                        <select
                          value={ing.quantity_estimate || ''}
                          onChange={(e) => {
                            const next = [...confirmedIngredients];
                            next[idx] = { ...ing, quantity_estimate: e.target.value };
                            setConfirmedIngredients(next);
                          }}
                          className="w-full md:w-44 rounded-md border border-slate-300 px-3 py-1.5 h-9 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          {getQuantityOptions(ing).map((opt) => (
                            <option key={opt} value={opt}>{opt || 'Select amount'}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'preferences':
        return (
          <div className="space-y-6">
            {/* Default Parameters Switch */}
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-900">Use Profile Settings</h2>
                <Switch
                  checked={useDefaultParams}
                  onChange={handleSwitchChange}
                />
              </div>
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-700">
                  {useDefaultParams 
                    ? `Using your profile: ${servings} servings, ${cookCap} min cook time${diet.length ? `, ${diet.join(', ')} diet` : ', no dietary restrictions'}${allergens.length ? `, avoiding ${allergens.join(', ')}` : ''}`
                    : 'Customize your meal preferences below'
                  }
                </p>
                {useDefaultParams && profile && (
                  <p className="text-xs text-slate-500 mt-2">
                    Last updated: {new Date().toLocaleTimeString()} (auto-synced from profile)
                  </p>
                )}
              </div>
            </div>

            {/* Basic numeric controls for constraints */}
            <div className={`rounded-xl p-6 shadow-sm border border-slate-200 transition-all duration-200 ${
              useDefaultParams 
                ? 'bg-slate-100' 
                : 'bg-white'
            }`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className={`text-lg font-semibold ${
                  useDefaultParams ? 'text-slate-500' : 'text-slate-900'
                }`}>
                  Meal Preferences
                </h2>
                {useDefaultParams && (
                  <div className="flex items-center space-x-2">
                    <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full font-medium">
                      Using Profile
                    </span>
                  </div>
                )}
              </div>
              

              
              <div className="space-y-6">
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    useDefaultParams ? 'text-slate-400' : 'text-slate-700'
                  }`}>
                    Number of Servings
                  </label>
                  <div className="flex items-center space-x-3">
                    <button 
                      onClick={() => setServings(Math.max(1, servings - 1))}
                      disabled={useDefaultParams}
                      className={`w-12 h-12 rounded-full text-xl font-bold transition-all ${
                        useDefaultParams 
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 active:bg-slate-300'
                      }`}
                    >
                      -
                    </button>
                    <span className={`text-2xl font-bold w-16 text-center ${
                      useDefaultParams ? 'text-slate-400' : 'text-slate-900'
                    }`}>
                      {servings}
                    </span>
                    <button 
                      onClick={() => setServings(Math.min(8, servings + 1))}
                      disabled={useDefaultParams}
                      className={`w-12 h-12 rounded-full text-xl font-bold transition-all ${
                        useDefaultParams 
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 active:bg-slate-300'
                      }`}
                    >
                      +
                    </button>
                  </div>
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-2 ${
                    useDefaultParams ? 'text-slate-400' : 'text-slate-700'
                  }`}>
                    Maximum Cook Time (minutes)
                  </label>
                  <div className="flex items-center space-x-3">
                    <button 
                      onClick={() => setCookCap(Math.max(10, cookCap - 5))}
                      disabled={useDefaultParams}
                      className={`w-12 h-12 rounded-full text-xl font-bold transition-all ${
                        useDefaultParams 
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 active:bg-slate-300'
                      }`}
                    >
                      -
                    </button>
                    <span className={`text-2xl font-bold w-20 text-center ${
                      useDefaultParams ? 'text-slate-400' : 'text-slate-900'
                    }`}>
                      {cookCap}
                    </span>
                    <button 
                      onClick={() => setCookCap(Math.min(60, cookCap + 5))}
                      disabled={useDefaultParams}
                      className={`w-12 h-12 rounded-full text-xl font-bold transition-all ${
                        useDefaultParams 
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 active:bg-slate-300'
                      }`}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Diet / allergen chip controls */}
            <div className={`rounded-xl p-6 shadow-sm border border-slate-200 transition-all duration-200 ${
              useDefaultParams 
                ? 'bg-slate-100' 
                : 'bg-white'
            }`}>
              <div className="flex items-center justify-between mb-4">
                <h2 className={`text-lg font-semibold ${
                  useDefaultParams ? 'text-slate-500' : 'text-slate-900'
                }`}>
                  Dietary Preferences
                </h2>
                {useDefaultParams && (
                  <div className="flex items-center space-x-2">
                    <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-1 rounded-full font-medium">
                      Using Profile
                    </span>
                  </div>
                )}
              </div>
              

              
              <div className="space-y-6">
                <Chips 
                  label="Diet" 
                  options={["vegetarian","vegan","pescatarian","halal_ok","kosher_ok"]} 
                  values={diet} 
                  onChange={setDiet}
                  disabled={useDefaultParams}
                />
                <Chips 
                  label="Allergens to Avoid" 
                  options={["dairy","gluten","nuts","peanut","shellfish","soy","egg","sesame"]} 
                  values={allergens} 
                  onChange={setAllergens}
                  disabled={useDefaultParams}
                />
              </div>
            </div>
          </div>
        );
      
      case 'review':
        return (
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Review Your Selections</h2>
              
              {/* Photos Summary */}
              <div className="mb-6">
                <h3 className="text-md font-medium text-slate-700 mb-3">📸 Photos Added</h3>
                <div className="space-y-2">
                  {fridge && <div className="flex items-center space-x-2"><span className="text-green-500">✅</span><span>Fridge photo</span></div>}
                  {pantry && <div className="flex items-center space-x-2"><span className="text-green-500">✅</span><span>Pantry photo</span></div>}
                  {freezer && <div className="flex items-center space-x-2"><span className="text-green-500">✅</span><span>Freezer photo</span></div>}
                  {!fridge && !pantry && !freezer && <div className="text-slate-500 italic">No photos added</div>}
                </div>
              </div>

              {/* Ingredients Summary */}
              <div className="mb-6">
                <h3 className="text-md font-medium text-slate-700 mb-3">🧾 Confirmed Ingredients</h3>
                {confirmedIngredients.filter(i=>i.included).length === 0 ? (
                  <div className="text-slate-500 text-sm">No ingredients selected.</div>
                ) : (
                  <div className="space-y-1 text-sm">
                    {confirmedIngredients.filter(i=>i.included).map((ing, i) => (
                      <div key={ing.ingredient_id + '-' + i} className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-green-400"></span>
                        <span className="font-medium text-slate-800">{ing.display_name || ing.ingredient_id}</span>
                        {ing.quantity_estimate && <span className="text-slate-500">- {ing.quantity_estimate}</span>}
                        <span className="text-[11px] text-slate-400">({ing.source_category})</span>
                      </div>
                    ))}
                  </div>
                )}
                {staplesAssumed.length > 0 && (
                  <p className="text-xs text-slate-500 mt-2">Includes staples like salt, oil, spices, and more.</p>
                )}
              </div>

              {/* Preferences Summary */}
              <div className="mb-6">
                <h3 className="text-md font-medium text-slate-700 mb-3 flex items-center gap-2">
                  <Settings className="w-4 h-4" />
                  Meal Preferences
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Utensils className="w-4 h-4 text-indigo-500" />
                    <span>{servings} servings</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-indigo-500" />
                    <span>Max {cookCap} minutes cook time</span>
                  </div>
                  {diet.length > 0 && (
                    <div className="flex items-center space-x-2">
                      <span className="text-indigo-500">🥗</span>
                      <span>Diet: {diet.join(', ').replace(/_/g, ' ')}</span>
                    </div>
                  )}
                  {allergens.length > 0 && (
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className="w-4 h-4 text-indigo-500" />
                      <span>Avoiding: {allergens.join(', ')}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Profile Settings Note */}
              {useDefaultParams && (
                <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                  <p className="text-sm text-indigo-800">
                    <strong>Note:</strong> Using your profile settings. You can change these in your profile anytime.
                  </p>
                </div>
              )}

              {/* Removed pre-detection copy as per request */}
            </div>
          </div>
        );
      case 'loading':
        return (
          <div className="min-h-[calc(100vh-160px)] flex items-center justify-center px-4">
            <div className="bg-white rounded-2xl p-10 shadow-sm border border-slate-200 max-w-xl w-full">
              <div className="flex items-center justify-center mb-6">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full border-4 border-slate-200" />
                  <div className="absolute inset-0 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
                </div>
              </div>
              <h2 className="text-xl font-semibold text-slate-900 text-center mb-2">Generating your meal plan…</h2>
              <p className="text-sm text-slate-600 text-center mb-4">Grab a sip—this can take up to 1–2 minutes. Our chef-bots are hustling.</p>
              <div className="text-sm text-slate-700 text-center min-h-[1.5rem]">{loadingMessages[loadingMessageIndex]}</div>
              <div className="mt-6 w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="h-2 bg-indigo-600 rounded-full transition-all" style={{ width: `${loadingProgress}%` }} />
              </div>
            </div>
          </div>
        );
      case 'detecting':
        return (
          <div className="min-h-[calc(100vh-160px)] flex items-center justify-center px-4">
            <div className="bg-white rounded-2xl p-10 shadow-sm border border-slate-200 max-w-xl w-full">
              <div className="flex items-center justify-center mb-6">
                <div className="relative">
                  <div className="w-16 h-16 rounded-full border-4 border-slate-200" />
                  <div className="absolute inset-0 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
                </div>
              </div>
              <h2 className="text-xl font-semibold text-slate-900 text-center mb-2">Detecting ingredients…</h2>
              <p className="text-sm text-slate-600 text-center mb-4">Sit tight—this can take up to 1–2 minutes. We’re zooming and enhancing like in the movies.</p>
              <div className="text-sm text-slate-700 text-center min-h-[1.5rem]">{detectingMessages[loadingMessageIndex]}</div>
              <div className="mt-6 w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="h-2 bg-emerald-600 rounded-full transition-all" style={{ width: `${loadingProgress}%` }} />
              </div>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <main className="bg-slate-50 min-h-screen">
      <StickyHeader
        title="Create Meal Plan"
        subtitle="Take photos and set preferences"
        icon="✨"
      />
      
      {/* Progress Tracker */}
      {currentStep !== 'loading' && currentStep !== 'detecting' && (
        <div className="bg-white border-b border-slate-200 px-6 py-6">
          <div className="max-w-2xl mx-auto relative">
            {(() => {
              const idx = steps.findIndex(s => s.key === currentStep);
              const pct = Math.max(0, Math.min(100, (idx / (steps.length - 1)) * 100));
              return (
                <>
                  <div className="absolute top-5 left-6 right-6 h-0.5 bg-slate-200 z-0" />
                  <div className="absolute top-5 left-6 h-0.5 bg-green-500 transition-all z-0" style={{ width: `calc(${pct}% - 3rem)` }} />
                </>
              );
            })()}
            <div className="grid grid-cols-4 gap-4 relative z-10">
              {steps.map((step, index) => (
                <div key={step.key} className="flex flex-col items-center">
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full text-sm font-semibold transition-all duration-300 ${
                    index === steps.findIndex(s => s.key === currentStep)
                      ? 'bg-indigo-600 text-white shadow-lg scale-110'
                      : index < steps.findIndex(s => s.key === currentStep)
                      ? 'bg-green-500 text-white'
                      : 'bg-slate-100 text-slate-400'
                  }`}>
                    {index < steps.findIndex(s => s.key === currentStep) ? <Check className="w-4 h-4" /> : index + 1}
                  </div>
                  <div className="mt-3 text-center">
                    <div className={`text-sm font-medium transition-colors duration-300 ${
                      currentStep === step.key ? 'text-indigo-600' : 'text-slate-500'
                    }`}>
                      {step.label}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Step Content */}
      <div className="max-w-2xl mx-auto px-4 py-6 pb-32 overflow-y-auto">
        {renderStepContent()}
      </div>

      {/* Floating Navigation */}
      {currentStep !== 'loading' && (
      <div className="fixed bottom-20 left-4 right-4 z-50">
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl border border-slate-100">
          <div className="flex items-center justify-between p-4">
            {currentStep !== 'photos' && (
              <button
                onClick={goToPreviousStep}
                className="px-4 py-2.5 rounded-lg font-medium transition-all duration-200 text-slate-600 hover:text-slate-800 hover:bg-slate-50"
              >
                ← Back
              </button>
            )}
            
            {currentStep === 'photos' ? (
              <button
                onClick={goToNextStep}
                disabled={!canProceed() || detect.isPending}
                className="flex-1 ml-4 px-6 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                {detect.isPending ? "🔍 Detecting Ingredients..." : "Detect Ingredients →"}
              </button>
            ) : currentStep === 'confirm' ? (
              <button
                onClick={goToNextStep}
                disabled={!canProceed()}
                className="px-6 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                Continue to Preferences →
              </button>
            ) : currentStep === 'review' ? (
              <button
                onClick={onSubmit}
                disabled={generate.isPending || (!fridge && !pantry && !freezer)}
                className="px-6 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                {generate.isPending ? "🍳 Generating Meal Plan..." : "Generate Meal Plan"}
              </button>
            ) : (
              <button
                onClick={goToNextStep}
                disabled={!canProceed()}
                className="px-6 py-2.5 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                {currentStep === 'preferences' ? 'Review Plan →' : 'Continue →'}
              </button>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Camera Modal */}
      {showCamera && (
        <CameraModal
          category={showCamera}
          onCapture={handleFileSelect}
          onClose={() => setShowCamera(null)}
        />
      )}
    </main>
  );
}

// Mobile-optimized Switch component
function Switch({ checked, onChange, className = "" }: { checked: boolean; onChange: (checked: boolean) => void; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
        checked ? 'bg-indigo-600' : 'bg-slate-200'
      } ${className}`}
    >
      <span
        className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform shadow-md ${
          checked ? 'translate-x-7' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

// Mobile-optimized category tiles with camera integration
function CategoryTiles({ setFridge, setPantry, setFreezer, fridge, pantry, freezer, onPhotoCapture }: any) {
  const items = [
    { key: "fridge", file: fridge, setter: setFridge, label: "Fridge", icon: "🥶", color: "blue" },
    { key: "pantry", file: pantry, setter: setPantry, label: "Pantry", icon: "🥫", color: "amber" },
    { key: "freezer", file: freezer, setter: setFreezer, label: "Freezer", icon: "🧊", color: "cyan" },
  ];
  const count = items.filter(i=>!!i.file).length;
  
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="flex space-x-2">
            {[1, 2, 3].map((num) => (
              <div
                key={num}
                className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                  num <= count ? 'bg-indigo-500' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
          <span className="text-sm font-semibold text-slate-700">{count}/3 photos added</span>
        </div>
        <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">Tap to add or change</span>
      </div>
      
      <div className="grid grid-cols-1 gap-4">
        {items.map((item, index) => (
          <div key={item.key} className="relative group">
            <button
              onClick={() => onPhotoCapture(item.key)}
              className={`w-full h-28 relative overflow-hidden transition-all duration-300 ${
                item.file 
                  ? 'bg-gradient-to-br from-green-50 to-emerald-100 border-2 border-green-200 shadow-sm' 
                  : 'bg-white border-2 border-dashed border-slate-300 hover:border-indigo-400 hover:bg-indigo-50'
              } rounded-xl`}
            >
              {/* Success checkmark - top right */}
              {item.file && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-sm z-20">
                                        <Check className="w-3 h-3 text-white" />
                </div>
              )}
              {/* Subtle background pattern */}
              {!item.file && (
                <div className="absolute inset-0 opacity-5">
                  <div className={`absolute top-3 right-3 w-8 h-8 ${item.color === 'blue' ? 'bg-blue-200' : item.color === 'amber' ? 'bg-amber-200' : 'bg-cyan-200'} rounded-full`}></div>
                  <div className={`absolute bottom-4 left-4 w-6 h-6 ${item.color === 'blue' ? 'bg-blue-200' : item.color === 'amber' ? 'bg-amber-200' : 'bg-cyan-200'} rounded-full`}></div>
                </div>
              )}
              
              {/* Content */}
              <div className="relative z-10 flex flex-col items-center justify-center h-full px-6">
                {item.file ? (
                  <div className="text-center space-y-1.5 py-8">
                    <div className={`w-12 h-12 ${item.color === 'blue' ? 'bg-blue-100 border-blue-200' : item.color === 'amber' ? 'bg-amber-100 border-amber-200' : 'bg-cyan-100 border-cyan-200'} border rounded-lg flex items-center justify-center mx-auto`}>
                      <span className="text-xl">{item.icon}</span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-700">{item.label}</p>
                      <p className="text-xs text-green-600 font-medium">Photo added - tap to change</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center space-y-1.5 py-8">
                    <div className={`w-12 h-12 ${item.color === 'blue' ? 'bg-blue-50 border-blue-200' : item.color === 'amber' ? 'bg-amber-50 border-amber-200' : 'bg-cyan-50 border-cyan-200'} border rounded-lg flex items-center justify-center mx-auto`}>
                      <span className="text-xl">{item.icon}</span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-700">{item.label}</p>
                      <p className="text-xs text-slate-500">Take a photo</p>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Hover effect */}
              {!item.file && (
                <div className={`absolute inset-0 ${item.color === 'blue' ? 'bg-blue-50' : item.color === 'amber' ? 'bg-amber-50' : 'bg-cyan-50'} opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl`} />
              )}
            </button>
            

          </div>
        ))}
      </div>
    </div>
  );
}

// Mobile-optimized chips component
function Chips({ label, options, values, onChange, disabled }: any) {
  function toggle(v: string) {
    if (disabled) return;
    const set = new Set(values);
    set.has(v) ? set.delete(v) : set.add(v);
    onChange(Array.from(set));
  }
  
  return (
    <div>
      <div className={`text-sm font-medium mb-3 ${
        disabled ? 'text-slate-400' : 'text-slate-700'
      }`}>
        {label}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {options.map((o:string)=> (
          <button 
            key={o} 
            onClick={()=>toggle(o)} 
            disabled={disabled}
            className={`h-12 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
              values.includes(o)
                ? disabled 
                  ? "bg-slate-300 text-slate-500 cursor-not-allowed border-2 border-slate-300" 
                  : "bg-indigo-600 text-white hover:bg-indigo-700 active:bg-indigo-800"
                : disabled 
                  ? "bg-slate-200 text-slate-400 cursor-not-allowed border-2 border-slate-200" 
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 active:bg-slate-300 border-2 border-transparent"
            }`}
          >
            {o.replace('_', ' ')}
          </button>
        ))}
      </div>
    </div>
  );
}

// Camera modal component
function CameraModal({ category, onCapture, onClose }: { category: string; onCapture: (category: string, file: File) => void; onClose: () => void }) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      // Fallback to file input
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context?.drawImage(video, 0, 0);
      
      console.log(`📸 Capturing photo for ${category}:`, {
        canvasSize: `${canvas.width}x${canvas.height}`,
        videoSize: `${video.videoWidth}x${video.videoHeight}`
      });
      
      canvas.toBlob((blob) => {
        if (blob) {
          // Create unique filename with timestamp to avoid conflicts
          const timestamp = Date.now();
          const uniqueName = `${category}_capture_${timestamp}.jpg`;
          
          console.log(`🖼️ Creating file from blob:`, {
            blobSize: blob.size,
            blobType: blob.type,
            fileName: uniqueName,
            category: category
          });
          
          const file = new File([blob], uniqueName, { type: 'image/jpeg' });
          
          console.log(`✅ File created successfully:`, {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: new Date(file.lastModified).toISOString(),
            isFile: file instanceof File
          });
          
          onCapture(category, file);
        } else {
          console.error('❌ Failed to create blob from canvas');
        }
      }, 'image/jpeg');
    } else {
      console.error('❌ Camera or canvas not available for photo capture');
    }
  };

  const handleFileInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      console.log(`📁 File uploaded for ${category}:`, {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: new Date(file.lastModified).toISOString(),
        isFile: file instanceof File,
        constructor: file.constructor.name
      });
      
      // Create a new file with the correct naming pattern to match server validation
      const timestamp = Date.now();
      const uniqueName = `${category}_capture_${timestamp}.jpg`;
      
      console.log(`🔄 Renaming uploaded file to match validation pattern:`, {
        originalName: file.name,
        newName: uniqueName,
        category: category
      });
      
      // Create a new File object with the correct name
      const renamedFile = new File([file], uniqueName, { 
        type: file.type,
        lastModified: file.lastModified
      });
      
      console.log(`✅ Renamed file created:`, {
        name: renamedFile.name,
        size: renamedFile.size,
        type: renamedFile.type,
        lastModified: new Date(renamedFile.lastModified).toISOString(),
        isFile: renamedFile instanceof File
      });
      
      onCapture(category, renamedFile);
    } else {
      console.log(`❌ No file selected for ${category}`);
    }
    
    // Reset the input to allow selecting the same file again
    event.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
      <div className="relative w-full h-full bg-black">
        {/* Camera view */}
        {stream && (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
        )}
        
        {/* Canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />
        
        {/* Camera controls */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
          <div className="flex items-center justify-center space-x-6">
            <button
              onClick={onClose}
              className="w-16 h-16 rounded-full bg-white/20 text-white text-xl font-bold"
            >
              ✕
            </button>
            
            <button
              onClick={capturePhoto}
              className="w-20 h-20 rounded-full bg-white border-4 border-white shadow-lg"
            />
            
            <label className="w-16 h-16 rounded-full bg-white/20 text-white text-xl font-bold flex items-center justify-center cursor-pointer">
              📁
              <input
                type="file"
                accept="image/*"
                onChange={handleFileInput}
                className="hidden"
              />
            </label>
          </div>
        </div>
        
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent p-6">
          <div className="flex items-center justify-between">
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-black/50 text-white text-lg"
            >
              ←
            </button>
            <h3 className="text-white font-semibold capitalize">{category} Photo</h3>
            <div className="w-10" />
          </div>
        </div>
      </div>
    </div>
  );
}



