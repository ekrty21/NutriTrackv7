import React, { useState } from 'react';
import { getMealSuggestions, generateMealFromIngredients, estimateMealNutrition } from '../services/geminiService';
import { type Meal } from '../types';
import { Icon, type IconName } from '../components/Icon';

interface AiPlannerTabProps {
  addMeal: (mealData: Omit<Meal, 'id'>) => void;
}

type Suggestion = {
  mealName: string;
  description: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

type EstimatedMeal = {
  mealName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

type Recipe = {
  mealName: string;
  description: string;
  ingredients: string[];
  instructions: string[];
};

type Feature = 'suggestions' | 'recipe' | 'estimator';

const TABS: { id: Feature, label: string, icon: IconName }[] = [
    { id: 'suggestions', label: 'Suggestions', icon: 'ai' },
    { id: 'recipe', label: 'Recipe', icon: 'plus' },
    { id: 'estimator', label: 'Estimator', icon: 'calculator' }
];

const LoadingSpinner: React.FC = () => (
    <div className="flex flex-col items-center justify-center text-center p-8 space-y-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-text-secondary">AI is thinking...</p>
    </div>
);

export const AiPlannerTab: React.FC<AiPlannerTabProps> = ({ addMeal }) => {
  const [activeFeature, setActiveFeature] = useState<Feature>('suggestions');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Suggestions state
  const [goal, setGoal] = useState<'bulking' | 'cutting'>('bulking');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

  // Recipe state
  const [ingredients, setIngredients] = useState('');
  const [generatedRecipe, setGeneratedRecipe] = useState<Recipe | null>(null);
  
  // Estimator state
  const [estimationInput, setEstimationInput] = useState('');
  const [estimatedMeal, setEstimatedMeal] = useState<EstimatedMeal | null>(null);
  
  const resetOutputs = () => {
    setSuggestions([]);
    setGeneratedRecipe(null);
    setEstimatedMeal(null);
    setError(null);
  };

  const handleGetSuggestions = async () => {
    setIsLoading(true);
    resetOutputs();
    try {
      const response = await getMealSuggestions(goal);
      const jsonText = response.text.trim();
      setSuggestions(JSON.parse(jsonText));
    } catch (e) {
      console.error(e);
      setError('Failed to get suggestions. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateRecipe = async () => {
    if (!ingredients.trim()) {
      setError('Please enter some ingredients.');
      return;
    }
    setIsLoading(true);
    resetOutputs();
    try {
      const response = await generateMealFromIngredients(ingredients);
      setGeneratedRecipe(JSON.parse(response.text.trim()));
    } catch (e) {
      console.error(e);
      setError('Failed to generate recipe. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleEstimateMeal = async () => {
    if (!estimationInput.trim()) {
      setError('Please describe your meal.');
      return;
    }
    setIsLoading(true);
    resetOutputs();
    try {
        const response = await estimateMealNutrition(estimationInput);
        setEstimatedMeal(JSON.parse(response.text.trim()));
    } catch (e) {
        console.error(e);
        setError('Failed to estimate nutrition. Please try again.');
    } finally {
        setIsLoading(false);
    }
  };

  const handleSaveRecipe = () => {
    if (!generatedRecipe) return;
    const newMeal: Omit<Meal, 'id'> = {
      name: generatedRecipe.mealName,
      servings: 1,
      ingredients: generatedRecipe.ingredients.map(ingStr => ({
        id: crypto.randomUUID(), name: ingStr, quantity: 1, unit: 'item', calories: 0, protein: 0, carbs: 0, fat: 0 
      })),
      caloriesPerServing: 0, proteinPerServing: 0, carbsPerServing: 0, fatPerServing: 0,
    };
    addMeal(newMeal);
    alert('Recipe saved! You can edit the nutritional details in the Meals tab.');
  };
  
  const handleSaveEstimatedMeal = () => {
    if (!estimatedMeal) return;
    const newMeal: Omit<Meal, 'id'> = {
        name: estimatedMeal.mealName,
        servings: 1,
        ingredients: [{
            id: crypto.randomUUID(),
            name: estimationInput.length > 60 ? estimationInput.substring(0, 57) + '...' : estimationInput,
            quantity: 1,
            unit: 'serving',
            calories: estimatedMeal.calories,
            protein: estimatedMeal.protein,
            carbs: estimatedMeal.carbs,
            fat: estimatedMeal.fat,
        }],
        caloriesPerServing: estimatedMeal.calories,
        proteinPerServing: estimatedMeal.protein,
        carbsPerServing: estimatedMeal.carbs,
        fatPerServing: estimatedMeal.fat,
    };
    addMeal(newMeal);
    alert('Estimated meal saved!');
  };


  const renderFeatureUI = () => {
    switch(activeFeature) {
        case 'suggestions': return (
            <div className="space-y-4">
                <div>
                    <label htmlFor="goal" className="block text-sm font-medium text-text-secondary mb-1">Select your goal:</label>
                    <select id="goal" value={goal} onChange={e => setGoal(e.target.value as 'bulking' | 'cutting')} className="w-full p-2 border border-gray-300 rounded-md bg-slate-50">
                        <option value="bulking">Bulking</option>
                        <option value="cutting">Cutting</option>
                    </select>
                </div>
                <button onClick={handleGetSuggestions} disabled={isLoading} className="w-full bg-primary text-white font-bold py-2 px-4 rounded disabled:bg-opacity-50 flex items-center justify-center gap-2">
                    <Icon name="ai" className="w-5 h-5" /> Get Suggestions
                </button>
            </div>
        );
        case 'recipe': return (
            <div className="space-y-4">
                <div>
                    <label htmlFor="ingredients" className="block text-sm font-medium text-text-secondary mb-1">Enter ingredients you have (comma separated):</label>
                    <textarea id="ingredients" rows={3} value={ingredients} onChange={e => setIngredients(e.target.value)} placeholder="e.g., chicken breast, rice, broccoli, soy sauce" className="w-full p-2 border border-gray-300 rounded-md bg-slate-50" />
                </div>
                <button onClick={handleGenerateRecipe} disabled={isLoading} className="w-full bg-primary text-white font-bold py-2 px-4 rounded disabled:bg-opacity-50 flex items-center justify-center gap-2">
                    <Icon name="plus" className="w-5 h-5" /> Generate Recipe
                </button>
            </div>
        );
        case 'estimator': return (
            <div className="space-y-4">
                <div>
                    <label htmlFor="estimationInput" className="block text-sm font-medium text-text-secondary mb-1">Describe a meal to estimate its nutrients:</label>
                    <textarea id="estimationInput" rows={3} value={estimationInput} onChange={e => setEstimationInput(e.target.value)} placeholder="e.g., A large cheeseburger with bacon, a side of sweet potato fries, and a milkshake." className="w-full p-2 border border-gray-300 rounded-md bg-slate-50" />
                </div>
                <button onClick={handleEstimateMeal} disabled={isLoading} className="w-full bg-primary text-white font-bold py-2 px-4 rounded disabled:bg-opacity-50 flex items-center justify-center gap-2">
                    <Icon name="calculator" className="w-5 h-5" /> Estimate Nutrients
                </button>
            </div>
        );
    }
  };
  
  const renderResults = () => {
    if (isLoading) return <LoadingSpinner />;
    
    if (suggestions.length > 0) return (
        <div className="space-y-3">
            <h3 className="font-bold text-lg">Suggestions for you:</h3>
            {suggestions.map((s, i) => (
                <div key={i} className="bg-surface rounded-lg shadow p-4 border border-slate-200">
                    <h4 className="font-bold text-text-primary">{s.mealName}</h4>
                    <p className="text-sm text-text-secondary mt-1 mb-3">{s.description}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs border-t pt-2">
                        <div><span className="font-semibold block">{Math.round(s.calories)}</span><span className="text-text-secondary">kcal</span></div>
                        <div><span className="font-semibold block">{Math.round(s.protein)}g</span><span className="text-text-secondary">Protein</span></div>
                        <div><span className="font-semibold block">{Math.round(s.carbs)}g</span><span className="text-text-secondary">Carbs</span></div>
                        <div><span className="font-semibold block">{Math.round(s.fat)}g</span><span className="text-text-secondary">Fat</span></div>
                    </div>
                </div>
            ))}
        </div>
    );
      
    if (generatedRecipe) return (
        <div className="bg-surface rounded-lg shadow p-4 space-y-4 border border-slate-200">
            <div className="flex justify-between items-start pb-2 border-b">
                <div>
                    <h3 className="text-xl font-bold text-text-primary">{generatedRecipe.mealName}</h3>
                    <p className="text-sm text-text-secondary mt-1">{generatedRecipe.description}</p>
                </div>
                <button onClick={handleSaveRecipe} className="bg-secondary text-white text-sm font-semibold px-3 py-1 rounded whitespace-nowrap">Save Meal</button>
            </div>
          <div>
            <h4 className="font-semibold mb-2">Ingredients:</h4>
            <ul className="list-disc list-inside text-sm space-y-1 text-text-secondary">
              {generatedRecipe.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-2">Instructions:</h4>
            <ol className="list-decimal list-inside text-sm space-y-2 text-text-secondary">
              {generatedRecipe.instructions.map((step, i) => <li key={i}>{step}</li>)}
            </ol>
          </div>
        </div>
    );
      
    if (estimatedMeal) return (
        <div className="bg-surface rounded-lg shadow p-4 space-y-4 border border-slate-200">
            <div className="flex justify-between items-start pb-2 border-b">
                <h3 className="text-xl font-bold text-text-primary">{estimatedMeal.mealName}</h3>
                <button onClick={handleSaveEstimatedMeal} className="bg-secondary text-white text-sm font-semibold px-3 py-1 rounded whitespace-nowrap">Save Meal</button>
            </div>
            <p className="text-sm text-text-secondary">Here's an AI-powered estimate for your meal:</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center p-4 bg-slate-50 rounded-lg">
                <div><span className="font-bold text-lg block">{Math.round(estimatedMeal.calories)}</span><span className="text-text-secondary text-sm">Calories</span></div>
                <div><span className="font-bold text-lg block">{Math.round(estimatedMeal.protein)}g</span><span className="text-text-secondary text-sm">Protein</span></div>
                <div><span className="font-bold text-lg block">{Math.round(estimatedMeal.carbs)}g</span><span className="text-text-secondary text-sm">Carbs</span></div>
                <div><span className="font-bold text-lg block">{Math.round(estimatedMeal.fat)}g</span><span className="text-text-secondary text-sm">Fat</span></div>
            </div>
        </div>
    );
    
    return null;
  };

  return (
    <div className="p-4 space-y-6">
      <div className="flex w-full bg-slate-200 rounded-full p-1">
        {TABS.map(tab => (
            <button
                key={tab.id}
                onClick={() => { setActiveFeature(tab.id); resetOutputs(); }}
                className={`flex-1 py-2 px-2 sm:px-4 rounded-full text-sm font-semibold transition-colors duration-300 flex items-center justify-center gap-2 ${
                    activeFeature === tab.id
                    ? 'bg-white text-primary shadow'
                    : 'text-slate-600 hover:bg-slate-300/50'
                }`}
            >
                <Icon name={tab.icon} className="w-5 h-5" />
                <span className="hidden sm:inline">{tab.label}</span>
            </button>
        ))}
      </div>
      
      <div className="bg-surface rounded-lg shadow p-4">
        {renderFeatureUI()}
      </div>

      {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">{error}</div>}
      
      {renderResults()}
    </div>
  );
};