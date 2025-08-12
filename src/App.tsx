import React, { useState, useEffect, useRef } from 'react';
import { Calculator, Heart, Download, Globe, Sun, Moon, Type, Share2, History, TrendingUp, User, Scale, Target, Activity } from 'lucide-react';

interface BMIEntry {
  id: string;
  date: string;
  bmi: number;
  category: string;
  weight: number;
  height: number;
  age: number;
  gender: string;
  weightUnit: string;
  heightUnit: string;
  bodyFat?: number;
  idealWeightRange?: { min: number; max: number };
}

interface Language {
  code: string;
  name: string;
  translations: Record<string, string>;
}

const languages: Language[] = [
  {
    code: 'en',
    name: 'English',
    translations: {
      title: 'BMI Calculator',
      subtitle: 'Professional Health Tracker',
      calculate: 'Calculate Your BMI',
      description: 'Enter your details to get your Body Mass Index',
      age: 'Age',
      gender: 'Gender',
      male: 'Male',
      female: 'Female',
      height: 'Height',
      weight: 'Weight',
      realTime: 'Real-time calculation',
      calculateBtn: 'Calculate BMI',
      reset: 'Reset',
      yourResult: 'Your BMI Result',
      share: 'Share',
      healthyRange: 'Healthy BMI range: 18.5 - 24.9',
      idealWeight: 'Ideal weight range',
      bodyFat: 'Estimated Body Fat',
      recommendations: 'Personalized Recommendations',
      history: 'BMI History',
      clearHistory: 'Clear History',
      table: 'Table',
      chart: 'Chart',
      date: 'Date',
      category: 'Category',
      export: 'Export',
      underweight: 'Underweight',
      normal: 'Normal Weight',
      overweight: 'Overweight',
      obese: 'Obese',
      darkMode: 'Dark Mode',
      largeText: 'Large Text',
      language: 'Language'
    }
  },
  {
    code: 'hi',
    name: 'हिंदी',
    translations: {
      title: 'बीएमआई कैलकुलेटर',
      subtitle: 'व्यावसायिक स्वास्थ्य ट्रैकर',
      calculate: 'अपना बीएमआई गणना करें',
      description: 'अपना बॉडी मास इंडेक्स प्राप्त करने के लिए अपना विवरण दर्ज करें',
      age: 'आयु',
      gender: 'लिंग',
      male: 'पुरुष',
      female: 'महिला',
      height: 'ऊंचाई',
      weight: 'वजन',
      realTime: 'रियल-टाइम गणना',
      calculateBtn: 'बीएमआई गणना करें',
      reset: 'रीसेट',
      yourResult: 'आपका बीएमआई परिणाम',
      share: 'साझा करें',
      healthyRange: 'स्वस्थ बीएमआई रेंज: 18.5 - 24.9',
      idealWeight: 'आदर्श वजन रेंज',
      bodyFat: 'अनुमानित शरीर की चर्बी',
      recommendations: 'व्यक्तिगत सिफारिशें',
      history: 'बीएमआई इतिहास',
      clearHistory: 'इतिहास साफ़ करें',
      table: 'तालिका',
      chart: 'चार्ट',
      date: 'दिनांक',
      category: 'श्रेणी',
      export: 'निर्यात',
      underweight: 'कम वजन',
      normal: 'सामान्य वजन',
      overweight: 'अधिक वजन',
      obese: 'मोटापा',
      darkMode: 'डार्क मोड',
      largeText: 'बड़ा टेक्स्ट',
      language: 'भाषा'
    }
  }
];

function App() {
  // State management
  const [age, setAge] = useState<string>('');
  const [gender, setGender] = useState<string>('male');
  const [height, setHeight] = useState<string>('');
  const [heightFt, setHeightFt] = useState<string>('');
  const [heightIn, setHeightIn] = useState<string>('');
  const [weight, setWeight] = useState<string>('');
  const [heightUnit, setHeightUnit] = useState<string>('cm');
  const [weightUnit, setWeightUnit] = useState<string>('kg');
  const [realTimeCalc, setRealTimeCalc] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [largeText, setLargeText] = useState<boolean>(false);
  const [currentLang, setCurrentLang] = useState<string>('en');
  const [bmiResult, setBmiResult] = useState<number | null>(null);
  const [bmiCategory, setBmiCategory] = useState<string>('');
  const [bodyFat, setBodyFat] = useState<number | null>(null);
  const [idealWeightRange, setIdealWeightRange] = useState<{ min: number; max: number } | null>(null);
  const [bmiHistory, setBmiHistory] = useState<BMIEntry[]>([]);
  const [showResults, setShowResults] = useState<boolean>(false);
  const [isCalculating, setIsCalculating] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const bmiDisplayRef = useRef<HTMLSpanElement>(null);
  const realTimeTimeoutRef = useRef<NodeJS.Timeout>();

  // Get current language translations
  const t = (key: string): string => {
    const lang = languages.find(l => l.code === currentLang);
    return lang?.translations[key] || key;
  };

  // Load settings from localStorage
  useEffect(() => {
    const savedDarkMode = localStorage.getItem('bmi-dark-mode') === 'true';
    const savedLargeText = localStorage.getItem('bmi-large-text') === 'true';
    const savedLang = localStorage.getItem('bmi-language') || 'en';
    const savedHistory = localStorage.getItem('bmi-history');

    setDarkMode(savedDarkMode);
    setLargeText(savedLargeText);
    setCurrentLang(savedLang);

    if (savedHistory) {
      try {
        setBmiHistory(JSON.parse(savedHistory));
      } catch (error) {
        console.error('Error loading BMI history:', error);
      }
    }
  }, []);

  // Apply theme and text size
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.classList.toggle('large-text', largeText);
  }, [darkMode, largeText]);

  // Real-time calculation
  useEffect(() => {
    if (realTimeCalc && height && weight) {
      if (realTimeTimeoutRef.current) {
        clearTimeout(realTimeTimeoutRef.current);
      }
      realTimeTimeoutRef.current = setTimeout(() => {
        calculateBMI(false);
      }, 500);
    }
    return () => {
      if (realTimeTimeoutRef.current) {
        clearTimeout(realTimeTimeoutRef.current);
      }
    };
  }, [height, heightFt, heightIn, weight, age, gender, realTimeCalc]);

  // Validation functions
  const validateInputs = (): boolean => {
    const errors: Record<string, string> = {};
    
    const heightInCm = getHeightInCm();
    const weightInKg = getWeightInKg();
    const ageNum = parseInt(age);

    if (!heightInCm || heightInCm < 100 || heightInCm > 250) {
      errors.height = 'Height must be between 100-250 cm';
    }
    
    if (!weightInKg || weightInKg < 20 || weightInKg > 200) {
      errors.weight = 'Weight must be between 20-200 kg';
    }
    
    if (!age || ageNum < 1 || ageNum > 120) {
      errors.age = 'Age must be between 1-120 years';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Unit conversion functions
  const getHeightInCm = (): number => {
    if (heightUnit === 'cm') {
      return parseFloat(height) || 0;
    } else {
      const ft = parseFloat(heightFt) || 0;
      const inches = parseFloat(heightIn) || 0;
      return (ft * 12 + inches) * 2.54;
    }
  };

  const getWeightInKg = (): number => {
    const w = parseFloat(weight) || 0;
    return weightUnit === 'kg' ? w : w / 2.20462;
  };

  // BMI calculation with enhanced features
  const calculateBMI = async (saveToHistory: boolean = true) => {
    if (!validateInputs()) return;

    setIsCalculating(true);
    
    // Simulate calculation delay for better UX
    await new Promise(resolve => setTimeout(resolve, 800));

    const heightInCm = getHeightInCm();
    const weightInKg = getWeightInKg();
    const heightInM = heightInCm / 100;
    const bmi = weightInKg / (heightInM * heightInM);
    
    const category = getBMICategory(bmi);
    const estimatedBodyFat = calculateBodyFat(bmi, parseInt(age), gender);
    const idealWeight = calculateIdealWeightRange(heightInCm, gender);

    setBmiResult(bmi);
    setBmiCategory(category);
    setBodyFat(estimatedBodyFat);
    setIdealWeightRange(idealWeight);
    setShowResults(true);

    // Animate BMI number
    animateBMINumber(bmi);

    if (saveToHistory) {
      const entry: BMIEntry = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        bmi: Math.round(bmi * 10) / 10,
        category,
        weight: Math.round(weightInKg * 10) / 10,
        height: Math.round(heightInCm),
        age: parseInt(age),
        gender,
        weightUnit,
        heightUnit,
        bodyFat: estimatedBodyFat,
        idealWeightRange: idealWeight
      };

      const newHistory = [entry, ...bmiHistory].slice(0, 50);
      setBmiHistory(newHistory);
      localStorage.setItem('bmi-history', JSON.stringify(newHistory));
    }

    setIsCalculating(false);
  };

  // Enhanced BMI category determination
  const getBMICategory = (bmi: number): string => {
    if (bmi < 18.5) return 'underweight';
    if (bmi < 25) return 'normal';
    if (bmi < 30) return 'overweight';
    return 'obese';
  };

  // Body fat estimation (Deurenberg formula)
  const calculateBodyFat = (bmi: number, age: number, gender: string): number => {
    const genderFactor = gender === 'male' ? 1 : 0;
    const bodyFat = (1.20 * bmi) + (0.23 * age) - (10.8 * genderFactor) - 5.4;
    return Math.max(0, Math.round(bodyFat * 10) / 10);
  };

  // Ideal weight range calculation (Robinson formula)
  const calculateIdealWeightRange = (heightCm: number, gender: string): { min: number; max: number } => {
    const heightInches = heightCm / 2.54;
    let idealWeight: number;
    
    if (gender === 'male') {
      idealWeight = 52 + (1.9 * (heightInches - 60));
    } else {
      idealWeight = 49 + (1.7 * (heightInches - 60));
    }
    
    const min = Math.round((idealWeight * 0.9) * 10) / 10;
    const max = Math.round((idealWeight * 1.1) * 10) / 10;
    
    return { min, max };
  };

  // Smooth number animation
  const animateBMINumber = (targetBMI: number) => {
    if (!bmiDisplayRef.current) return;
    
    const duration = 1500;
    const startTime = Date.now();
    const startValue = 0;
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const currentValue = startValue + (targetBMI - startValue) * easeProgress;
      
      if (bmiDisplayRef.current) {
        bmiDisplayRef.current.textContent = currentValue.toFixed(1);
      }
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    animate();
  };

  // Enhanced recommendations
  const getDetailedRecommendations = (category: string, age: number, gender: string, bmi: number): string[] => {
    const baseRecommendations: Record<string, string[]> = {
      underweight: [
        'Consult a healthcare professional to rule out underlying conditions',
        'Focus on nutrient-dense, calorie-rich foods like nuts, avocados, and healthy oils',
        'Include protein-rich foods: lean meats, fish, eggs, legumes, and dairy',
        'Eat frequent, smaller meals (5-6 times per day)',
        'Incorporate strength training to build muscle mass',
        'Consider protein supplements if recommended by your doctor',
        'Stay hydrated but avoid drinking large amounts before meals'
      ],
      normal: [
        'Maintain your current healthy lifestyle habits',
        'Continue regular physical activity (150+ minutes moderate exercise per week)',
        'Follow a balanced diet with plenty of fruits and vegetables',
        'Include whole grains, lean proteins, and healthy fats',
        'Stay hydrated with 8+ glasses of water daily',
        'Get adequate sleep (7-9 hours per night)',
        'Monitor your weight regularly to maintain this healthy range'
      ],
      overweight: [
        'Create a moderate caloric deficit (300-500 calories per day)',
        'Increase physical activity to 200+ minutes per week',
        'Focus on portion control and mindful eating practices',
        'Include more fiber-rich foods to increase satiety',
        'Reduce processed foods and added sugars',
        'Consider consulting a registered dietitian',
        'Track your food intake using a food diary or app'
      ],
      obese: [
        'Consult healthcare professionals for a comprehensive weight management plan',
        'Start with low-impact exercises like walking, swimming, or cycling',
        'Focus on sustainable dietary changes rather than restrictive diets',
        'Consider behavioral therapy or weight loss support groups',
        'Monitor for obesity-related health conditions regularly',
        'Set realistic, achievable weight loss goals (1-2 lbs per week)',
        'Consider medical interventions if recommended by your doctor'
      ]
    };

    let recommendations = [...baseRecommendations[category]];

    // Age-specific recommendations
    if (age >= 50) {
      recommendations.push('Include weight-bearing exercises to maintain bone density');
      recommendations.push('Consider vitamin D and calcium supplementation');
      recommendations.push('Focus on balance and flexibility exercises to prevent falls');
    }

    if (age >= 65) {
      recommendations.push('Prioritize protein intake to prevent muscle loss');
      recommendations.push('Stay socially active and engaged in physical activities');
    }

    // Gender-specific recommendations
    if (gender === 'female') {
      recommendations.push('Ensure adequate iron intake, especially if menstruating');
      recommendations.push('Include calcium-rich foods for bone health');
      
      if (age >= 40) {
        recommendations.push('Monitor hormonal changes that may affect weight');
        recommendations.push('Consider discussing hormone therapy with your doctor if appropriate');
      }
    }

    if (gender === 'male' && age >= 40) {
      recommendations.push('Monitor testosterone levels as they may affect muscle mass');
      recommendations.push('Focus on cardiovascular health with regular check-ups');
    }

    return recommendations.slice(0, 6);
  };

  // Export functionality
  const exportToCSV = () => {
    if (bmiHistory.length === 0) return;

    const headers = ['Date', 'BMI', 'Category', 'Weight (kg)', 'Height (cm)', 'Age', 'Gender', 'Body Fat %'];
    const csvContent = [
      headers.join(','),
      ...bmiHistory.map(entry => [
        new Date(entry.date).toLocaleDateString(),
        entry.bmi,
        t(entry.category),
        entry.weight,
        entry.height,
        entry.age,
        t(entry.gender),
        entry.bodyFat || 'N/A'
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bmi-history-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Settings handlers
  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    localStorage.setItem('bmi-dark-mode', newMode.toString());
  };

  const toggleLargeText = () => {
    const newSize = !largeText;
    setLargeText(newSize);
    localStorage.setItem('bmi-large-text', newSize.toString());
  };

  const changeLanguage = (langCode: string) => {
    setCurrentLang(langCode);
    localStorage.setItem('bmi-language', langCode);
  };

  const resetForm = () => {
    setAge('');
    setGender('male');
    setHeight('');
    setHeightFt('');
    setHeightIn('');
    setWeight('');
    setHeightUnit('cm');
    setWeightUnit('kg');
    setShowResults(false);
    setBmiResult(null);
    setBmiCategory('');
    setBodyFat(null);
    setIdealWeightRange(null);
    setValidationErrors({});
  };

  const clearHistory = () => {
    if (window.confirm('Are you sure you want to clear all BMI history? This cannot be undone.')) {
      setBmiHistory([]);
      localStorage.removeItem('bmi-history');
    }
  };

  const shareResult = () => {
    if (!bmiResult) return;
    
    const shareText = `My BMI: ${bmiResult.toFixed(1)} (${t(bmiCategory)}) - Calculate yours with this professional BMI Calculator!`;
    
    if (navigator.share) {
      navigator.share({
        title: t('title'),
        text: shareText,
        url: window.location.href
      });
    } else {
      // Fallback to copying to clipboard
      navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
      alert('Result copied to clipboard!');
    }
  };

  // Get category color
  const getCategoryColor = (category: string): string => {
    const colors = {
      underweight: 'from-blue-500 to-blue-600',
      normal: 'from-green-500 to-green-600',
      overweight: 'from-yellow-500 to-yellow-600',
      obese: 'from-red-500 to-red-600'
    };
    return colors[category as keyof typeof colors] || colors.normal;
  };

  const getCategoryTextColor = (category: string): string => {
    const colors = {
      underweight: 'text-blue-600 dark:text-blue-400',
      normal: 'text-green-600 dark:text-green-400',
      overweight: 'text-yellow-600 dark:text-yellow-400',
      obese: 'text-red-600 dark:text-red-400'
    };
    return colors[category as keyof typeof colors] || colors.normal;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-all duration-500">
      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl">
                <Heart className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {t('title')}
                </h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {t('subtitle')}
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {/* Language Toggle */}
              <div className="relative">
                <select
                  value={currentLang}
                  onChange={(e) => changeLanguage(e.target.value)}
                  className="appearance-none bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 pr-8 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  aria-label={t('language')}
                >
                  {languages.map(lang => (
                    <option key={lang.code} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
                <Globe className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
              
              {/* Large Text Toggle */}
              <button
                onClick={toggleLargeText}
                className={`p-2 rounded-lg transition-colors ${
                  largeText 
                    ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400' 
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
                aria-label={t('largeText')}
              >
                <Type className="w-5 h-5" />
              </button>
              
              {/* Dark Mode Toggle */}
              <button
                onClick={toggleDarkMode}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                aria-label={t('darkMode')}
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Calculator Card */}
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 transition-all duration-300 hover:shadow-2xl">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {t('calculate')}
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                {t('description')}
              </p>
            </div>

            <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); calculateBMI(); }}>
              {/* Personal Info Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="age" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('age')}
                  </label>
                  <input
                    type="number"
                    id="age"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                      validationErrors.age 
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                        : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700'
                    } text-gray-900 dark:text-white`}
                    placeholder="25"
                    min="1"
                    max="120"
                    aria-describedby={validationErrors.age ? 'age-error' : undefined}
                  />
                  {validationErrors.age && (
                    <p id="age-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
                      {validationErrors.age}
                    </p>
                  )}
                </div>
                
                <div>
                  <label htmlFor="gender" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('gender')}
                  </label>
                  <select
                    id="gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-all"
                  >
                    <option value="male">{t('male')}</option>
                    <option value="female">{t('female')}</option>
                  </select>
                </div>
              </div>

              {/* Height Input */}
              <div>
                <label htmlFor="height" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('height')}
                </label>
                <div className="flex">
                  {heightUnit === 'cm' ? (
                    <input
                      type="number"
                      id="height"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      className={`flex-1 px-4 py-3 border rounded-l-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                        validationErrors.height 
                          ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                          : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700'
                      } text-gray-900 dark:text-white`}
                      placeholder="170"
                      step="0.1"
                      aria-describedby={validationErrors.height ? 'height-error' : undefined}
                    />
                  ) : (
                    <div className="flex flex-1">
                      <input
                        type="number"
                        value={heightFt}
                        onChange={(e) => setHeightFt(e.target.value)}
                        className={`w-1/2 px-4 py-3 border rounded-l-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                          validationErrors.height 
                            ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                            : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700'
                        } text-gray-900 dark:text-white`}
                        placeholder="5"
                        min="1"
                        max="8"
                      />
                      <input
                        type="number"
                        value={heightIn}
                        onChange={(e) => setHeightIn(e.target.value)}
                        className={`w-1/2 px-4 py-3 border-t border-b border-r focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                          validationErrors.height 
                            ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                            : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700'
                        } text-gray-900 dark:text-white`}
                        placeholder="9"
                        min="0"
                        max="11"
                      />
                    </div>
                  )}
                  <div className="flex bg-gray-100 dark:bg-gray-600 rounded-r-xl border border-l-0 border-gray-300 dark:border-gray-600">
                    <button
                      type="button"
                      onClick={() => setHeightUnit('cm')}
                      className={`px-4 py-3 text-sm font-medium transition-colors ${
                        heightUnit === 'cm'
                          ? 'bg-blue-500 text-white'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-500'
                      }`}
                    >
                      cm
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeightUnit('ft')}
                      className={`px-4 py-3 text-sm font-medium rounded-r-xl transition-colors ${
                        heightUnit === 'ft'
                          ? 'bg-blue-500 text-white'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-500'
                      }`}
                    >
                      ft/in
                    </button>
                  </div>
                </div>
                {validationErrors.height && (
                  <p id="height-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {validationErrors.height}
                  </p>
                )}
              </div>

              {/* Weight Input */}
              <div>
                <label htmlFor="weight" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {t('weight')}
                </label>
                <div className="flex">
                  <input
                    type="number"
                    id="weight"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className={`flex-1 px-4 py-3 border rounded-l-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                      validationErrors.weight 
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                        : 'border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700'
                    } text-gray-900 dark:text-white`}
                    placeholder="70"
                    step="0.1"
                    aria-describedby={validationErrors.weight ? 'weight-error' : undefined}
                  />
                  <div className="flex bg-gray-100 dark:bg-gray-600 rounded-r-xl border border-l-0 border-gray-300 dark:border-gray-600">
                    <button
                      type="button"
                      onClick={() => setWeightUnit('kg')}
                      className={`px-4 py-3 text-sm font-medium transition-colors ${
                        weightUnit === 'kg'
                          ? 'bg-blue-500 text-white'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-500'
                      }`}
                    >
                      kg
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeightUnit('lbs')}
                      className={`px-4 py-3 text-sm font-medium rounded-r-xl transition-colors ${
                        weightUnit === 'lbs'
                          ? 'bg-blue-500 text-white'
                          : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-500'
                      }`}
                    >
                      lbs
                    </button>
                  </div>
                </div>
                {validationErrors.weight && (
                  <p id="weight-error" className="mt-1 text-sm text-red-600 dark:text-red-400">
                    {validationErrors.weight}
                  </p>
                )}
              </div>

              {/* Real-time Toggle */}
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="realTime"
                  checked={realTimeCalc}
                  onChange={(e) => setRealTimeCalc(e.target.checked)}
                  className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                />
                <label htmlFor="realTime" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t('realTime')}
                </label>
              </div>

              {/* Buttons */}
              <div className="flex space-x-4">
                <button
                  type="submit"
                  disabled={isCalculating}
                  className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 focus:ring-4 focus:ring-blue-300 dark:focus:ring-blue-800 transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isCalculating ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  ) : (
                    <>
                      <Calculator className="w-5 h-5" />
                      <span>{t('calculateBtn')}</span>
                    </>
                  )}
                </button>
                
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-4 focus:ring-gray-300 dark:focus:ring-gray-600 transition-all duration-200"
                >
                  {t('reset')}
                </button>
              </div>
            </form>

            {/* Results */}
            {showResults && bmiResult && (
              <div className="mt-8 p-6 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-600 rounded-2xl border border-gray-200 dark:border-gray-600 animate-fade-in">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    {t('yourResult')}
                  </h3>
                  <button
                    onClick={shareResult}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>{t('share')}</span>
                  </button>
                </div>

                <div className={`bg-gradient-to-r ${getCategoryColor(bmiCategory)} p-6 rounded-xl text-white mb-6`}>
                  <div className="flex items-center justify-between">
                    <div className="text-center">
                      <div className="text-4xl font-bold mb-2">
                        <span ref={bmiDisplayRef}>0.0</span>
                      </div>
                      <div className="text-sm opacity-90">BMI</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-semibold mb-2">
                        {t(bmiCategory)}
                      </div>
                      <div className="text-sm opacity-90">Category</div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  {idealWeightRange && (
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                      <div className="flex items-center space-x-2 mb-2">
                        <Target className="w-5 h-5 text-green-500" />
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {t('idealWeight')}
                        </span>
                      </div>
                      <div className="text-lg font-bold text-green-600 dark:text-green-400">
                        {idealWeightRange.min} - {idealWeightRange.max} kg
                      </div>
                    </div>
                  )}
                  
                  {bodyFat && (
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-600">
                      <div className="flex items-center space-x-2 mb-2">
                        <Scale className="w-5 h-5 text-blue-500" />
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {t('bodyFat')}
                        </span>
                      </div>
                      <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                        {bodyFat}%
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-200 dark:border-blue-800 mb-6">
                  <p className="text-center text-blue-800 dark:text-blue-200 font-medium">
                    {t('healthyRange')}
                  </p>
                </div>

                <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border border-gray-200 dark:border-gray-600">
                  <div className="flex items-center space-x-2 mb-4">
                    <Activity className="w-5 h-5 text-purple-500" />
                    <h4 className="font-bold text-gray-900 dark:text-white">
                      {t('recommendations')}
                    </h4>
                  </div>
                  <ul className="space-y-2">
                    {getDetailedRecommendations(bmiCategory, parseInt(age) || 25, gender, bmiResult).map((rec, index) => (
                      <li key={index} className="flex items-start space-x-2">
                        <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span className="text-gray-700 dark:text-gray-300">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* History Section */}
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-8 transition-all duration-300 hover:shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-3">
                <History className="w-6 h-6 text-purple-500" />
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {t('history')}
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={exportToCSV}
                  disabled={bmiHistory.length === 0}
                  className="flex items-center space-x-2 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('export')}</span>
                </button>
                <button
                  onClick={clearHistory}
                  disabled={bmiHistory.length === 0}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {t('clearHistory')}
                </button>
              </div>
            </div>

            {bmiHistory.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400 text-lg">
                  No BMI calculations yet. Calculate your first BMI above!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {bmiHistory.slice(0, 10).map((entry) => (
                  <div
                    key={entry.id}
                    className="bg-gradient-to-r from-gray-50 to-white dark:from-gray-700 dark:to-gray-600 p-4 rounded-xl border border-gray-200 dark:border-gray-600 hover:shadow-md transition-all duration-200"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="text-center">
                          <div className={`text-2xl font-bold ${getCategoryTextColor(entry.category)}`}>
                            {entry.bmi}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">BMI</div>
                        </div>
                        <div>
                          <div className={`font-semibold ${getCategoryTextColor(entry.category)}`}>
                            {t(entry.category)}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {entry.weight} kg • {entry.height} cm
                          </div>
                          {entry.bodyFat && (
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              Body Fat: {entry.bodyFat}%
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {new Date(entry.date).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {new Date(entry.date).toLocaleTimeString()}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {entry.age}y • {t(entry.gender)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {bmiHistory.length > 10 && (
                  <div className="text-center py-4">
                    <p className="text-gray-500 dark:text-gray-400">
                      Showing 10 of {bmiHistory.length} entries
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;