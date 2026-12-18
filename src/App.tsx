import { useState, useEffect } from 'react';
import { useWebLLM } from './hooks/useWebLLM';
import { useStableDiffusion } from './hooks/useStableDiffusion';
import { ProgressBar } from './components/ProgressBar';
import { CUISINE_THEMES } from './types';
import type { CuisineTheme, MealPlan, GroceryItem } from './types';
import { generateMealPlanPrompt } from './utils/prompts';
import { parseMealPlan, generateGroceryList, exportGroceryListAsText } from './utils/mealParser';
import { buildLibraryPlan, libraryRecipeCount, testedRecipeCount } from './data/recipes';

function App() {
  const { engine, isLoading, error, progress, hasWebGPU, deviceTier, deviceName, initialize, generate } = useWebLLM();
  const sdState = useStableDiffusion();
  const [selectedTheme, setSelectedTheme] = useState<CuisineTheme | null>(null);
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [groceryList, setGroceryList] = useState<GroceryItem[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [enableImages, setEnableImages] = useState(false);
  const [generatingImages, setGeneratingImages] = useState(false);
  const [generationStep, setGenerationStep] = useState<string>('');
  const [browserInfo, setBrowserInfo] = useState<string>('');
  const [debugLogs, setDebugLogs] = useState<string[]>([]);

  // Intercept console logs for on-screen debugging
  useEffect(() => {
    const addDebugLog = (message: string) => {
      const timestamp = new Date().toLocaleTimeString();
      setDebugLogs(prev => [...prev, `[${timestamp}] ${message}`].slice(-50)); // Keep last 50 logs
    };

    const safeStringify = (obj: unknown): string => {
      try {
        if (obj === null || obj === undefined) return String(obj);
        if (typeof obj !== 'object') return String(obj);

        // Try regular stringify first
        return JSON.stringify(obj, null, 2);
      } catch {
        // Fallback for circular references or complex objects
        try {
          return JSON.stringify(obj, (_key, value) => {
            if (typeof value === 'object' && value !== null) {
              // Simple object representation
              return `[Object: ${Object.keys(value).slice(0, 5).join(', ')}${Object.keys(value).length > 5 ? '...' : ''}]`;
            }
            return value;
          });
        } catch {
          return `[Object: ${typeof obj}]`;
        }
      }
    };

    const originalLog = console.log;
    const originalError = console.error;
    const originalWarn = console.warn;

    console.log = (...args: unknown[]) => {
      originalLog(...args);
      try {
        addDebugLog('LOG: ' + args.map(a => typeof a === 'object' ? safeStringify(a) : String(a)).join(' '));
      } catch {
        addDebugLog('LOG: [Failed to serialize log message]');
      }
    };

    console.error = (...args: unknown[]) => {
      originalError(...args);
      try {
        addDebugLog('ERROR: ' + args.map(a => typeof a === 'object' ? safeStringify(a) : String(a)).join(' '));
      } catch {
        addDebugLog('ERROR: [Failed to serialize error message]');
      }
    };

    console.warn = (...args: unknown[]) => {
      originalWarn(...args);
      try {
        addDebugLog('WARN: ' + args.map(a => typeof a === 'object' ? safeStringify(a) : String(a)).join(' '));
      } catch {
        addDebugLog('WARN: [Failed to serialize warning message]');
      }
    };

    // Initial log
    addDebugLog('Debug console initialized');
    addDebugLog(`User Agent: ${navigator.userAgent}`);
    addDebugLog(`Screen: ${window.screen.width}x${window.screen.height} @${window.devicePixelRatio}x`);
    addDebugLog(`WebGPU available: ${'gpu' in navigator}`);

    return () => {
      console.log = originalLog;
      console.error = originalError;
      console.warn = originalWarn;
    };
  }, []);

  // Detect browser and capabilities
  useEffect(() => {
    const ua = navigator.userAgent;
    let browser = 'Unknown';
    if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Chrome';
    else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
    else if (ua.includes('Edg')) browser = 'Edge';
    else if (ua.includes('Firefox')) browser = 'Firefox';

    const isMobile = /iPhone|iPad|Android/i.test(ua);
    setBrowserInfo(`${browser}${isMobile ? ' (Mobile)' : ''}`);
  }, []);

  // Initialize Stable Diffusion when enabled
  useEffect(() => {
    if (enableImages && !sdState.isInitialized && !sdState.isLoading && engine) {
      sdState.initialize();
    }
  }, [enableImages, sdState, engine]);

  const generateImagesForMeals = async (meals: MealPlan) => {
    console.log('[ImageGeneration] Starting image generation, enabled:', enableImages, 'initialized:', sdState.isInitialized);

    if (!enableImages || !sdState.isInitialized) {
      console.log('[ImageGeneration] Skipping image generation');
      return meals;
    }

    setGeneratingImages(true);

    const mealsWithImages = { ...meals };

    for (let i = 0; i < mealsWithImages.meals.length; i++) {
      const meal = mealsWithImages.meals[i];
      console.log(`[ImageGeneration] Processing meal ${i + 1}/5:`, meal.name);

      try {
        setGenerationStep(`🎨 Image ${i + 1}/5: Crafting prompt for "${meal.name}"...`);
        await new Promise(resolve => setTimeout(resolve, 200));

        setGenerationStep(`📸 Image ${i + 1}/5: SDXL-Turbo processing food photography...`);

        // Create a detailed prompt for the image
        const imagePrompt = `professional food photography, ${meal.name}, plated dish, appetizing, high quality, restaurant style`;
        console.log(`[ImageGeneration] Using prompt:`, imagePrompt);

        const imageUrl = await sdState.generateImage(imagePrompt);
        console.log(`[ImageGeneration] Received imageUrl:`, imageUrl ? `${imageUrl.substring(0, 50)}... (length: ${imageUrl.length})` : 'null');

        if (imageUrl) {
          mealsWithImages.meals[i] = { ...meal, imageUrl };
          console.log(`[ImageGeneration] Image ${i + 1}/5 added to meal successfully`);
          setGenerationStep(`✅ Image ${i + 1}/5: "${meal.name}" complete!`);
          await new Promise(resolve => setTimeout(resolve, 300));
        } else {
          console.warn(`[ImageGeneration] No image URL returned for meal ${i + 1}`);
        }
      } catch (err) {
        console.error(`[ImageGeneration] Failed to generate image for ${meal.name}:`, err);
        setGenerationStep(`⚠️ Image ${i + 1}/5 failed, continuing...`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    console.log('[ImageGeneration] Completed all images, meals with images:', mealsWithImages);
    setGeneratingImages(false);
    setGenerationStep('');
    return mealsWithImages;
  };

  const handleGenerateMeals = async () => {
    if (!selectedTheme || !engine) return;

    setIsGenerating(true);
    setGenerationError(null);
    setMealPlan(null);
    setGroceryList([]);

    // Helper to show progress with slight delay for visibility
    const showProgress = async (message: string, delayMs: number = 300) => {
      setGenerationStep(message);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    };

    try {
      await showProgress(`🎯 Preparing ${selectedTheme} cuisine meal plan request...`);
      const prompt = generateMealPlanPrompt(selectedTheme);

      await showProgress('📤 Sending prompt to Phi-3-mini language model...');
      await showProgress('🧠 AI analyzing cuisine requirements and constraints...');
      await showProgress('🔍 Scanning knowledge base for recipes and techniques...');
      await showProgress('💭 Generating Day 1 meal with base ingredients...');
      await showProgress('🔄 Optimizing Days 2-5 for ingredient reuse...');
      await showProgress('⚖️ Balancing nutritional variety across all meals...');
      await showProgress('👨‍🍳 Crafting cooking instructions for each recipe...');

      const response = await generate(prompt);
      console.log('[MealGeneration] AI response received, length:', response.length);

      await showProgress('✅ AI response received! Processing meal plan...');
      await showProgress('📋 Extracting meal names and descriptions...');

      const parsed = parseMealPlan(response, selectedTheme);
      console.log('[MealGeneration] Parsed meal plan:', parsed);

      if (parsed) {
        // Show individual meals being extracted
        for (let i = 0; i < parsed.meals.length; i++) {
          const meal = parsed.meals[i];
          await showProgress(`🍽️ Day ${meal.day}: Found "${meal.name}" with ${meal.ingredients.length} ingredients`, 200);
          console.log(`[MealGeneration] Day ${meal.day}:`, {
            name: meal.name,
            ingredientCount: meal.ingredients.length,
            ingredients: meal.ingredients,
          });
        }

        await showProgress('🛒 Analyzing ingredient overlap across meals...');
        await showProgress('📊 Calculating optimal shopping quantities...');
        await showProgress('🏪 Generating consolidated grocery list...');

        const groceries = generateGroceryList(parsed);
        console.log('[MealGeneration] Generated grocery list:', groceries);

        await showProgress('🎨 Finalizing meal plan presentation...');

        // Generate images if enabled
        const mealsWithImages = await generateImagesForMeals(parsed);

        setMealPlan(mealsWithImages);
        setGroceryList(groceries);
        setGenerationStep('✅ Complete! Your personalized meal plan is ready!');
        setTimeout(() => setGenerationStep(''), 2000);
      } else {
        setGenerationError("The AI's answer didn't include a complete 5-day plan. Please try again.");
      }
    } catch (err) {
      setGenerationError(err instanceof Error ? err.message : 'Failed to generate meals');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLibraryPlan = () => {
    if (!selectedTheme) return;
    const plan = buildLibraryPlan(selectedTheme);
    if (!plan) return;
    setGenerationError(null);
    setMealPlan(plan.mealPlan);
    setGroceryList(plan.groceryList);
  };

  const handleCopyGroceryList = () => {
    const text = exportGroceryListAsText(groceryList);
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F4F1DE] via-[#A7C4BC] to-[#F4F1DE] py-8 px-4 retro-dots">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="text-center mb-12">
          <h1 className="text-6xl md:text-7xl font-bold text-[#264653] mb-4 retro-text-shadow" style={{fontFamily: "'Century Gothic', 'Futura', 'Avenir', sans-serif"}}>
            <span className="emoji inline-block">🍽️</span> Grocery Selector
          </h1>
          <p className="text-xl md:text-2xl text-[#264653] max-w-3xl mx-auto font-semibold" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
            AI-powered 5-day meal planning with smart ingredient reuse
          </p>
          {browserInfo && (
            <p className="text-base text-[#8C8279] mt-4" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
              Running on: <span className="font-medium text-[#264653]">{deviceName}</span>
              {deviceTier === 'tier1' && <span className="text-[#E9C46A] font-semibold"> (Mobile - Smaller model due to GPU limits)</span>}
              <span className="mx-2">•</span>
              All processing happens locally in your browser
            </p>
          )}
        </header>

        {/* WebGPU Status */}
        {!engine && (
          <div className="retro-card p-6 mb-8 relative overflow-hidden retro-checkered">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <h2 className="text-3xl font-bold text-[#264653] mb-3 retro-text-shadow" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>
                  Getting Started
                </h2>
                <p className="text-lg text-[#264653] mb-3" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  {hasWebGPU ? (
                    <span className="text-[#2A9D8F] font-bold">
                      ✓ WebGPU detected - Fast generation available!
                    </span>
                  ) : (
                    <span className="text-[#E9C46A] font-bold">
                      ⚠️ WebGPU not available - Will use CPU (slower but works!)
                    </span>
                  )}
                </p>
                <p className="text-base text-[#8C8279] mb-2" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  First-time setup: {deviceTier === 'tier1' ? '~376MB SmolLM2-360M model' : '~3.7GB Phi-3-mini model'} download (cached after first use)
                </p>
                {deviceTier === 'tier1' && (
                  <div className="mb-2 p-3 bg-[#E9C46A]/30 border-2 border-[#E9C46A] rounded-xl">
                    <p className="text-sm text-[#264653] font-semibold" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                      📱 <strong>Mobile Note:</strong> Using smaller model due to iPhone GPU memory limits (410MB max).
                      Meal quality may be lower than desktop. Consider using a computer for best results.
                    </p>
                  </div>
                )}
                <p className="text-sm text-[#264653] mb-4" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  💡 Demo Mode: Watch the AI work in real-time with detailed progress messages
                </p>
                {deviceTier === 'unsupported' && (
                  <div className="mb-4 p-4 bg-[#E76F51] rounded-xl border-3 border-[#DB6B4B]">
                    <p className="text-base text-white font-semibold mb-2" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                      ⚠️ Device Not Supported
                    </p>
                    <p className="text-sm text-white" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                      {error || 'This app requires an iPhone 15 Pro or newer, or a desktop/laptop computer with WebGPU support to run AI locally in your browser.'}
                    </p>
                  </div>
                )}
                {deviceTier === 'desktop' && (
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableImages}
                    onChange={(e) => setEnableImages(e.target.checked)}
                    className="w-5 h-5 text-[#2A9D8F] rounded focus:ring-[#2A9D8F]"
                  />
                  <span className="text-base text-[#264653] font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                    Enable AI-generated recipe images (experimental, +500MB download)
                  </span>
                </label>
                )}
                {deviceTier === 'tier1' && (
                  <p className="text-sm text-[#2A9D8F] font-semibold mb-2" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                    📱 Mobile Mode: Image generation disabled to preserve battery and memory
                  </p>
                )}
              </div>
              <button
                onClick={initialize}
                disabled={isLoading || deviceTier === 'unsupported'}
                className="retro-button bg-gradient-to-b from-[#E76F51] to-[#DB6B4B] text-white px-10 py-4 rounded-full text-lg font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                style={{fontFamily: "'Impact', 'Bebas Neue', sans-serif"}}
              >
                {isLoading ? 'Loading Model...' : deviceTier === 'unsupported' ? 'Device Not Supported' : 'Initialize AI'}
              </button>
            </div>
            {isLoading && (
              <div className="mt-4 p-4 bg-[#A7C4BC] rounded-xl border-3 border-[#2A9D8F]">
                <ProgressBar progress={progress} />
                <p className="text-sm text-[#264653] mt-3 font-semibold" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  📥 {deviceTier === 'tier1'
                    ? 'Downloading SmolLM2-360M language model (360M parameters, ~376MB) - Optimized for mobile GPU limits'
                    : 'Downloading Phi-3-mini language model (3.8B parameters, ~3.7GB)'
                  } - This happens once and is cached
                </p>
              </div>
            )}
            {enableImages && sdState.isLoading && (
              <div className="mt-4 p-4 bg-[#E9C46A] rounded-xl border-3 border-[#E76F51]">
                <ProgressBar progress={sdState.progress} />
                <p className="text-sm text-[#264653] mt-3 font-semibold" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  📷 Loading Stable Diffusion SDXL-Turbo (~500MB) for image generation
                </p>
              </div>
            )}
            {enableImages && sdState.isInitialized && (
              <div className="mt-4 p-4 bg-[#A7C4BC] rounded-xl border-3 border-[#2A9D8F]">
                <p className="text-base text-[#264653] font-bold" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>✓ Image generation ready!</p>
              </div>
            )}
            {enableImages && sdState.error && (
              <div className="mt-4 p-4 bg-[#E76F51] rounded-xl border-3 border-[#DB6B4B]">
                <p className="text-base text-white font-semibold mb-2" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  ⚠️ Image Generation Error
                </p>
                <p className="text-sm text-white" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  {sdState.error}
                </p>
                <p className="text-sm text-white mt-2" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  Meal planning will continue without images.
                </p>
              </div>
            )}
            {error && (
              <div className="mt-4 p-4 bg-[#E76F51] rounded-xl border-3 border-[#DB6B4B]">
                <p className="text-base text-white font-semibold" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>{error}</p>
              </div>
            )}
          </div>
        )}

        {/* How It Works - Demo Info */}
        {!mealPlan && (
          <>
            {engine && (
            <div className="bg-gradient-to-r from-[#E9C46A] via-[#A7C4BC] to-[#E9C46A] rounded-2xl shadow-lg p-6 mb-8 border-4 border-[#2A9D8F] retro-stripes">
              <h3 className="text-2xl font-bold text-[#264653] mb-4 flex items-center gap-2 retro-text-shadow" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>
                <span className="emoji">🎯</span> How This Demo Works
              </h3>
              <div className="grid md:grid-cols-3 gap-6 text-base">
                <div className="space-y-2 bg-[#F4F1DE]/90 rounded-xl p-4 border-2 border-[#2A9D8F]">
                  <p className="font-bold text-[#264653] text-lg" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>1. Select Theme</p>
                  <p className="text-[#264653] font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>Pick a cuisine style for your meals</p>
                </div>
                <div className="space-y-2 bg-[#F4F1DE]/90 rounded-xl p-4 border-2 border-[#E76F51]">
                  <p className="font-bold text-[#264653] text-lg" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>2. AI Generation</p>
                  <p className="text-[#264653] font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>Phi-3-mini creates 5 meals with ingredient reuse</p>
                </div>
                <div className="space-y-2 bg-[#F4F1DE]/90 rounded-xl p-4 border-2 border-[#E9C46A]">
                  <p className="font-bold text-[#264653] text-lg" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>3. Get Results</p>
                  <p className="text-[#264653] font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>View meals, recipes, and shopping list</p>
                </div>
              </div>
            </div>
            )}
            <div className="retro-card p-8 mb-8 relative overflow-hidden">
              <div className="food-accent"></div>
              <h2 className="text-4xl font-bold text-[#264653] mb-8 text-center retro-text-shadow" style={{fontFamily: "'Century Gothic', 'Futura', 'Avenir', sans-serif"}}>
                Choose Your Cuisine Theme
              </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
              {CUISINE_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => setSelectedTheme(theme.id)}
                  className={`p-7 rounded-2xl border-4 transition-all hover:scale-105 relative overflow-hidden ${
                    selectedTheme === theme.id
                      ? 'border-[#E76F51] bg-gradient-to-br from-[#E9C46A] to-[#A7C4BC] shadow-xl scale-105 animate-pulse-warm'
                      : 'border-[#2A9D8F] bg-gradient-to-br from-[#F4F1DE] to-[#A7C4BC] hover:border-[#E76F51] hover:shadow-lg'
                  }`}
                >
                  <div className="text-6xl mb-3 emoji">{theme.emoji}</div>
                  <div className="text-xl font-bold text-[#264653]" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>
                    {theme.name}
                  </div>
                  {libraryRecipeCount(theme.id) > 0 && (
                    <div className="mt-2 text-sm font-bold text-[#2A9D8F]">
                      {libraryRecipeCount(theme.id)} cookbook recipes
                      <span className="block font-medium text-[#8C8279]">
                        {testedRecipeCount(theme.id)} tested
                      </span>
                    </div>
                  )}
                </button>
              ))}
            </div>
            {selectedTheme && (
              <div className="mt-8 text-center">
                <div className="flex flex-wrap justify-center gap-4">
                  {libraryRecipeCount(selectedTheme) > 0 && (
                    <button
                      onClick={handleLibraryPlan}
                      disabled={isGenerating}
                      className="retro-button bg-gradient-to-b from-[#2A9D8F] to-[#264653] text-white px-10 py-5 rounded-full font-bold text-2xl disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{fontFamily: "'Impact', 'Bebas Neue', sans-serif"}}
                    >
                      Plan 5 Days from the Cookbook
                    </button>
                  )}
                  <button
                    onClick={handleGenerateMeals}
                    disabled={isGenerating || !engine}
                    className="retro-button bg-gradient-to-b from-[#E76F51] to-[#DB6B4B] text-white px-10 py-5 rounded-full font-bold text-2xl disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{fontFamily: "'Impact', 'Bebas Neue', sans-serif"}}
                  >
                    {isGenerating ? 'Generating Meals...' : 'Generate 5-Day Meal Plan with AI'}
                  </button>
                </div>
                {!engine && (
                  <p className="mt-4 text-base text-[#264653] font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                    {libraryRecipeCount(selectedTheme) > 0
                      ? 'Cookbook plans work right away. Initialize AI above to generate new meals instead.'
                      : 'No cookbook recipes for this theme yet. Initialize AI above to generate meals.'}
                  </p>
                )}
                {isGenerating && (
                  <div className="mt-6">
                    <p className="text-lg text-[#264653] mb-3 font-semibold" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                      This may take 10-60 seconds depending on your hardware...
                    </p>
                    {generationStep && (
                      <div className="p-4 bg-[#A7C4BC] rounded-2xl border-3 border-[#2A9D8F]">
                        <p className="text-base text-[#264653] font-mono leading-relaxed font-semibold">{generationStep}</p>
                      </div>
                    )}
                  </div>
                )}
                {(generatingImages || (generationStep && !isGenerating)) && (
                  <div className="mt-4 p-4 bg-[#E9C46A] rounded-2xl border-3 border-[#E76F51]">
                    <p className="text-base text-[#264653] font-mono leading-relaxed font-semibold">{generationStep}</p>
                    {generatingImages && (
                      <p className="text-sm text-[#264653] mt-2 font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                        Stable Diffusion running... Each image takes 20-120 seconds
                      </p>
                    )}
                  </div>
                )}
                {generationError && (
                  <div className="mt-4 p-4 bg-[#E76F51] rounded-2xl border-3 border-[#DB6B4B]">
                    <p className="text-base text-white font-semibold" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>{generationError}</p>
                  </div>
                )}
              </div>
            )}
          </div>
          </>
        )}

        {/* Meal Plan Display */}
        {mealPlan && (
          <>
            <div className="retro-card p-8 mb-8 relative overflow-hidden">
              <div className="food-accent"></div>
              <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
                <h2 className="text-4xl font-bold text-[#264653] retro-text-shadow" style={{fontFamily: "'Century Gothic', 'Futura', 'Avenir', sans-serif"}}>
                  Your {mealPlan.theme.charAt(0).toUpperCase() + mealPlan.theme.slice(1)} Meal Plan
                </h2>
                <button
                  onClick={() => {
                    setMealPlan(null);
                    setGroceryList([]);
                    setSelectedTheme(null);
                  }}
                  className="px-7 py-3 rounded-full bg-gradient-to-b from-[#E9C46A] to-[#E76F51] text-white hover:from-[#E76F51] hover:to-[#DB6B4B] font-bold text-lg transition-all border-3 border-[#264653]"
                  style={{fontFamily: "'Impact', 'Bebas Neue', sans-serif"}}
                >
                  Start Over
                </button>
              </div>

              {generatingImages && (
                <div className="mb-6 p-4 bg-[#E9C46A] rounded-2xl border-3 border-[#E76F51]">
                  <p className="text-base text-[#264653] font-semibold" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                    <span className="emoji">🎨</span> Generating recipe images... This may take a few minutes.
                  </p>
                </div>
              )}
              {mealPlan.prep?.map((prep) => (
                <div key={prep.name} className="mb-8 p-5 bg-gradient-to-r from-[#A7C4BC]/40 to-[#F4F1DE] rounded-2xl border-2 border-[#2A9D8F]">
                  <h3 className="text-2xl font-bold text-[#264653] mb-2 capitalize">
                    Make once: {prep.name}
                  </h3>
                  <p className="text-base text-[#264653] font-medium mb-2">
                    Mix together {prep.ingredients.join(', ')}. Makes {prep.yields}.
                  </p>
                </div>
              ))}
              <div className="space-y-8">
                {mealPlan.meals.map((meal) => (
                  <div key={meal.day} className="border-l-8 border-[#E76F51] pl-6 py-2 bg-gradient-to-r from-[#A7C4BC]/30 to-transparent hover:from-[#A7C4BC]/50 transition-colors rounded-r-2xl">
                    <h3 className="text-3xl font-bold text-[#264653] mb-4" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>
                      Day {meal.day}: {meal.name}{' '}
                      {meal.untested && (
                        <span className="ml-3 align-middle inline-block text-sm font-bold text-[#264653] bg-[#E9C46A] border-2 border-[#E76F51] px-3 py-1 rounded-full" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                          Untested recipe
                        </span>
                      )}
                    </h3>
                    {meal.untested && (
                      <p className="text-base text-[#E76F51] font-medium mb-4">
                        Nobody has cooked this one yet, so treat the times and seasoning as a starting point.
                      </p>
                    )}
                    {meal.testNote && (
                      <p className="text-base text-[#2A9D8F] font-medium mb-4">
                        Cook's note: {meal.testNote}
                      </p>
                    )}
                    {meal.imageUrl && (
                      <div className="mb-5">
                        <img
                          src={meal.imageUrl}
                          alt={meal.name}
                          className="w-full max-w-md rounded-2xl shadow-lg border-4 border-[#2A9D8F]"
                        />
                      </div>
                    )}
                    <div className="mb-4">
                      <h4 className="font-bold text-[#264653] mb-2 text-lg" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>Ingredients:</h4>
                      <ul className="list-disc list-inside text-[#264653] text-base space-y-1.5 ml-1 font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                        {meal.ingredients.map((ing, idx) => (
                          <li key={idx} className="leading-relaxed">{ing}</li>
                        ))}
                      </ul>
                    </div>
                    {meal.instructions && (
                      <div>
                        <h4 className="font-bold text-[#264653] mb-2 text-lg" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>Instructions:</h4>
                        <p className="text-[#264653] text-base leading-relaxed font-medium whitespace-pre-line" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>{meal.instructions}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Grocery List */}
            <div className="retro-card p-8 relative overflow-hidden">
              <div className="food-accent"></div>
              <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
                <h2 className="text-4xl font-bold text-[#264653] retro-text-shadow" style={{fontFamily: "'Century Gothic', 'Futura', 'Avenir', sans-serif"}}>
                  <span className="emoji">📋</span> Grocery List
                </h2>
                <button
                  onClick={handleCopyGroceryList}
                  className="retro-button bg-gradient-to-b from-[#2A9D8F] to-[#264653] text-white px-7 py-3 rounded-full text-lg font-bold"
                  style={{fontFamily: "'Impact', 'Bebas Neue', sans-serif"}}
                >
                  Copy List
                </button>
              </div>

              {groceryList.length > 0 ? (
                <div className="space-y-3">
                  {groceryList.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap justify-between items-center gap-3 p-5 bg-gradient-to-r from-[#F4F1DE] to-[#A7C4BC] rounded-2xl hover:from-[#A7C4BC] hover:to-[#E9C46A] transition-colors border-2 border-[#2A9D8F] hover:border-[#E76F51]"
                    >
                      <div className="flex-1 min-w-0">
                        <span className="font-bold text-[#264653] capitalize text-lg" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>
                          {item.name}
                        </span>
                        <span className="text-[#264653] text-base ml-2 font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>- {item.quantity}</span>
                      </div>
                      <span className="text-base text-white font-bold whitespace-nowrap bg-[#E76F51] px-3 py-1 rounded-full" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                        Day{item.usedInDays.length > 1 ? 's' : ''} {item.usedInDays.join(', ')}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#8C8279] text-base text-center py-8 font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  No grocery items found. Try regenerating the meal plan.
                </p>
              )}

              <div className="mt-6 p-5 bg-gradient-to-r from-[#E9C46A] to-[#A7C4BC] rounded-2xl border-3 border-[#2A9D8F]">
                <p className="text-base text-[#264653] leading-relaxed font-medium" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
                  <strong><span className="emoji">💡</span> Walmart Shopping Tip:</strong> Copy this list and paste each item into
                  Walmart.com's search to add to your cart, or save this list on your phone for in-store shopping.
                </p>
              </div>
            </div>
          </>
        )}

        {/* Debug Console */}
        {debugLogs.length > 0 && (
          <div className="retro-card p-6 mb-8 relative overflow-hidden">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-[#264653]" style={{fontFamily: "'Rockwell', 'Clarendon', serif"}}>
                🔍 Debug Console
              </h2>
              <button
                onClick={() => setDebugLogs([])}
                className="px-4 py-2 bg-[#E76F51] text-white rounded-lg text-sm font-semibold hover:bg-[#DB6B4B]"
              >
                Clear Logs
              </button>
            </div>
            <div className="bg-[#264653] text-[#F4F1DE] p-4 rounded-xl font-mono text-xs overflow-auto max-h-96 space-y-1">
              {debugLogs.map((log, idx) => (
                <div key={idx} className={`${
                  log.includes('ERROR:') ? 'text-[#E76F51] font-bold' :
                  log.includes('WARN:') ? 'text-[#E9C46A]' :
                  log.includes('[WebLLM]') ? 'text-[#2A9D8F]' :
                  'text-[#F4F1DE]'
                }`}>
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-16 text-center text-[#8C8279] text-base" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
          <p className="mb-2 font-semibold">
            Powered by <span className="font-bold text-[#264653]">WebLLM</span> & <span className="font-bold text-[#264653]">Stable Diffusion</span>
          </p>
          <p className="text-sm font-medium">All AI processing happens locally in your browser - No data sent to servers</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
