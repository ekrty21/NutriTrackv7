import React, { useState } from 'react';
import { type Meal, type Ingredient } from '../types';
import { Icon } from '../components/Icon';

interface MealsTabProps {
  meals: Meal[];
  addMeal: (mealData: Omit<Meal, 'id'>) => void;
  updateMeal: (updatedMeal: Meal) => void;
  deleteMeal: (id: string) => void;
}

export const MealsTab: React.FC<MealsTabProps> = ({ meals, addMeal, updateMeal, deleteMeal }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);

  const openAddModal = () => {
    setEditingMeal(null);
    setIsModalOpen(true);
  };

  const openEditModal = (meal: Meal) => {
    setEditingMeal(meal);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingMeal(null);
  };
  
  const handleSaveMeal = (mealData: Omit<Meal, 'id'>, id?: string) => {
    if (id) {
      updateMeal({ ...mealData, id });
    } else {
      addMeal(mealData);
    }
    closeModal();
  };

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-text-primary">Your Meals</h2>
        <button onClick={openAddModal} className="bg-primary text-white rounded-full p-2 shadow-lg">
          <Icon name="plus" />
        </button>
      </div>
      <div className="space-y-4">
        {meals.length > 0 ? (
          meals.map(meal => (
            <MealCard key={meal.id} meal={meal} onEdit={openEditModal} onDelete={deleteMeal} />
          ))
        ) : (
          <p className="text-text-secondary text-center py-8">You haven't added any meals yet.</p>
        )}
      </div>

      {isModalOpen && (
        <MealFormModal
          meal={editingMeal}
          onSave={handleSaveMeal}
          onClose={closeModal}
        />
      )}
    </div>
  );
};

const MealCard: React.FC<{ meal: Meal, onEdit: (meal: Meal) => void, onDelete: (id: string) => void }> = ({ meal, onEdit, onDelete }) => {
    const [isExpanded, setIsExpanded] = useState(false);
  return (
    <div className="bg-surface rounded-lg shadow p-4">
        <div className="flex justify-between items-start">
            <div>
                <h3 className="text-lg font-bold text-text-primary">{meal.name}</h3>
                <p className="text-sm text-text-secondary">{Math.round(meal.caloriesPerServing)} kcal &bull; {meal.servings} serving(s)</p>
            </div>
            <div className="flex items-center gap-2">
                <button onClick={() => onEdit(meal)} className="text-primary"><Icon name="edit" /></button>
                <button onClick={() => onDelete(meal.id)} className="text-red-500"><Icon name="trash" /></button>
                <button onClick={() => setIsExpanded(!isExpanded)} className="text-text-secondary">
                    <Icon name={isExpanded ? 'chevron-up' : 'chevron-down'} />
                </button>
            </div>
        </div>
        {isExpanded && (
            <div className="mt-4 border-t pt-4">
                <h4 className="font-semibold mb-2">Ingredients:</h4>
                <ul className="list-disc list-inside text-text-secondary text-sm space-y-1">
                    {meal.ingredients.map(ing => <li key={ing.id}>{ing.quantity} {ing.unit} {ing.name}</li>)}
                </ul>
            </div>
        )}
    </div>
  );
};

type IngredientFormData = {
    name: string;
    servings: string; // How many servings of this ingredient are used
    caloriesPerServing: string;
    proteinPerServing: string;
    carbsPerServing: string;
    fatPerServing: string;
};


const MealFormModal: React.FC<{
  meal: Meal | null;
  onSave: (mealData: Omit<Meal, 'id'>, id?: string) => void;
  onClose: () => void;
}> = ({ meal, onSave, onClose }) => {
    const [name, setName] = useState(meal?.name || '');
    const [servings, setServings] = useState(meal?.servings || 1);
    const [ingredients, setIngredients] = useState<IngredientFormData[]>(
      meal?.ingredients.map(ing => ({
        name: ing.name,
        servings: String(ing.quantity),
        // Reverse calculate per-serving values for editing
        caloriesPerServing: ing.quantity > 0 ? String(ing.calories / ing.quantity) : '0',
        proteinPerServing: ing.quantity > 0 ? String(ing.protein / ing.quantity) : '0',
        carbsPerServing: ing.quantity > 0 ? String(ing.carbs / ing.quantity) : '0',
        fatPerServing: ing.quantity > 0 ? String(ing.fat / ing.quantity) : '0',
      })) || [{ name: '', servings: '', caloriesPerServing: '', proteinPerServing: '', carbsPerServing: '', fatPerServing: '' }]
    );

    const handleIngredientChange = (index: number, field: keyof IngredientFormData, value: string) => {
        const newIngredients = [...ingredients];
        newIngredients[index][field] = value;
        setIngredients(newIngredients);
    };

    const addIngredient = () => {
        setIngredients([...ingredients, { name: '', servings: '', caloriesPerServing: '', proteinPerServing: '', carbsPerServing: '', fatPerServing: '' }]);
    };
    
    const removeIngredient = (index: number) => {
        setIngredients(ingredients.filter((_, i) => i !== index));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const numServings = Number(servings) || 1;
        
        let totalCalories = 0;
        let totalProtein = 0;
        let totalCarbs = 0;
        let totalFat = 0;

        const finalIngredients: Ingredient[] = ingredients
            .filter(ing => ing.name.trim() !== '')
            .map(ing => {
                const ingServings = Number(ing.servings) || 0;
                const ingCalsPerServing = Number(ing.caloriesPerServing) || 0;
                const ingProteinPerServing = Number(ing.proteinPerServing) || 0;
                const ingCarbsPerServing = Number(ing.carbsPerServing) || 0;
                const ingFatPerServing = Number(ing.fatPerServing) || 0;

                const ingTotalCalories = ingServings * ingCalsPerServing;
                const ingTotalProtein = ingServings * ingProteinPerServing;
                const ingTotalCarbs = ingServings * ingCarbsPerServing;
                const ingTotalFat = ingServings * ingFatPerServing;

                totalCalories += ingTotalCalories;
                totalProtein += ingTotalProtein;
                totalCarbs += ingTotalCarbs;
                totalFat += ingTotalFat;

                return {
                    id: crypto.randomUUID(),
                    name: ing.name,
                    quantity: ingServings,
                    unit: 'serving(s)',
                    calories: ingTotalCalories,
                    protein: ingTotalProtein,
                    carbs: ingTotalCarbs,
                    fat: ingTotalFat,
                };
            });

        const mealData = {
            name,
            servings: numServings,
            ingredients: finalIngredients,
            caloriesPerServing: numServings > 0 ? totalCalories / numServings : 0,
            proteinPerServing: numServings > 0 ? totalProtein / numServings : 0,
            carbsPerServing: numServings > 0 ? totalCarbs / numServings : 0,
            fatPerServing: numServings > 0 ? totalFat / numServings : 0,
        };
        onSave(mealData, meal?.id);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20">
            <div className="bg-surface rounded-lg shadow-xl p-4 w-full max-w-lg m-4 max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center pb-2 border-b">
                  <h3 className="text-lg font-bold">{meal ? 'Edit Meal' : 'Add Meal'}</h3>
                  <button onClick={onClose}><Icon name="close" /></button>
                </div>
                <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pr-2 space-y-4 pt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 sm:col-span-1">
                      <label htmlFor="mealName" className="block text-sm font-medium text-text-secondary mb-1">Meal Name</label>
                      <input id="mealName" type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full p-2 border rounded bg-slate-50" />
                    </div>
                    <div>
                      <label htmlFor="servings" className="block text-sm font-medium text-text-secondary mb-1">Total Servings in Recipe</label>
                      <input id="servings" type="number" min="1" value={servings} onChange={e => setServings(Number(e.target.value))} required className="w-full p-2 border rounded bg-slate-50" />
                    </div>
                  </div>
                  
                  <h4 className="font-semibold pt-2 border-t">Ingredients</h4>
                  <div className="space-y-3">
                  {ingredients.map((ing, i) => (
                      <div key={i} className="p-3 border rounded-md space-y-3 bg-slate-50/50 relative">
                        <button type="button" onClick={() => removeIngredient(i)} className="absolute top-2 right-2 text-red-500 hover:text-red-700 p-1 rounded-full">
                          <Icon name="close" className="w-4 h-4" />
                        </button>
                          
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <div className="sm:col-span-2"><label className="text-sm font-medium">Name</label><input type="text" placeholder="e.g. Chicken Breast" value={ing.name} onChange={e => handleIngredientChange(i, 'name', e.target.value)} required className="w-full mt-1 p-2 border rounded bg-white" /></div>
                              <div className="sm:col-span-1"><label className="text-sm font-medium">Servings Used</label><input type="number" min="0" step="any" placeholder="e.g. 2.5" value={ing.servings} onChange={e => handleIngredientChange(i, 'servings', e.target.value)} required className="w-full mt-1 p-2 border rounded bg-white" /></div>
                          </div>

                          <div className="pt-2">
                            <p className="text-sm font-medium text-text-secondary mb-1">Nutrition per Ingredient Serving:</p>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <div><label className="text-sm">Calories</label><input type="number" min="0" value={ing.caloriesPerServing} onChange={e => handleIngredientChange(i, 'caloriesPerServing', e.target.value)} required className="w-full mt-1 p-2 border rounded bg-white" /></div>
                              <div><label className="text-sm">Protein (g)</label><input type="number" min="0" value={ing.proteinPerServing} onChange={e => handleIngredientChange(i, 'proteinPerServing', e.target.value)} required className="w-full mt-1 p-2 border rounded bg-white" /></div>
                              <div><label className="text-sm">Carbs (g)</label><input type="number" min="0" value={ing.carbsPerServing} onChange={e => handleIngredientChange(i, 'carbsPerServing', e.target.value)} required className="w-full mt-1 p-2 border rounded bg-white" /></div>
                              <div><label className="text-sm">Fat (g)</label><input type="number" min="0" value={ing.fatPerServing} onChange={e => handleIngredientChange(i, 'fatPerServing', e.target.value)} required className="w-full mt-1 p-2 border rounded bg-white" /></div>
                            </div>
                          </div>
                      </div>
                  ))}
                  </div>
                  <button type="button" onClick={addIngredient} className="text-primary text-sm font-semibold mt-2">+ Add Ingredient</button>

                  <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
                      <button type="button" onClick={onClose} className="px-4 py-2 rounded text-text-secondary">Cancel</button>
                      <button type="submit" className="px-4 py-2 rounded bg-primary text-white">Save Meal</button>
                  </div>
                </form>
            </div>
        </div>
    );
};