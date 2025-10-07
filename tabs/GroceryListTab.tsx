import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { type Meal, type WeeklyPlan, type GroceryCategory, type GroceryItem } from '../types';
import { Icon } from '../components/Icon';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { categorizeGroceryList } from '../services/geminiService';

interface GroceryListTabProps {
  meals: Meal[];
}

const LoadingSpinner: React.FC = () => (
    <div className="flex flex-col items-center justify-center text-center p-8 space-y-3">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-text-secondary text-sm">AI is categorizing your list...</p>
    </div>
);

export const GroceryListTab: React.FC<GroceryListTabProps> = ({ meals }) => {
  const [weeklyPlan, setWeeklyPlan] = useLocalStorage<WeeklyPlan>('nutritrack-weeklyPlan', {});
  const [manualItems, setManualItems] = useLocalStorage<GroceryItem[]>('nutritrack-manualItems', []);
  const [categorizedList, setCategorizedList] = useState<GroceryCategory[]>([]);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isAddMealModalOpen, setIsAddMealModalOpen] = useState(false);
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);

  const combinedList = useMemo(() => {
    const generatedItems: GroceryItem[] = [];
    Object.entries(weeklyPlan).forEach(([mealId, servings]) => {
      const meal = meals.find(m => m.id === mealId);
      if (meal) {
        meal.ingredients.forEach(ing => {
            const totalQuantity = ing.quantity * servings;
            // Simple check to avoid "0 serving(s)"
            if (totalQuantity > 0) {
                 generatedItems.push({
                    id: `${mealId}-${ing.id}`,
                    text: `${totalQuantity.toLocaleString()} ${ing.unit} ${ing.name}`,
                    completed: false,
                    mealSource: meal.name
                });
            }
        });
      }
    });
    return [...generatedItems, ...manualItems];
  }, [weeklyPlan, meals, manualItems]);

  const runCategorization = useCallback(async () => {
      if (combinedList.length === 0) {
          setCategorizedList([]);
          return;
      }
      setIsCategorizing(true);
      setError(null);
      try {
        const itemTexts = combinedList.map(item => item.text);
        const response = await categorizeGroceryList(itemTexts);
        const parsedCategories: { category: string; items: string[] }[] = JSON.parse(response.text.trim());
        
        // Map the categorized text back to our GroceryItem objects
        const newCategorizedList = parsedCategories.map(cat => ({
            ...cat,
            items: cat.items.map(itemText => {
                const originalItem = combinedList.find(item => item.text === itemText);
                return originalItem || { id: crypto.randomUUID(), text: itemText, completed: false };
            }).filter(item => item !== undefined) // Filter out any potential misses
        }));
        setCategorizedList(newCategorizedList);

      } catch (e) {
          console.error(e);
          setError("AI categorization failed. Displaying uncategorized list.");
          // Fallback to uncategorized list on error
          setCategorizedList([{ category: "All Items", items: combinedList }]);
      } finally {
          setIsCategorizing(false);
      }
  }, [combinedList]);

  useEffect(() => {
    runCategorization();
  }, [runCategorization]);

  const addMealToPlan = (mealId: string, servings: number) => {
    setWeeklyPlan(prev => ({ ...prev, [mealId]: (prev[mealId] || 0) + servings }));
  };
  
  const updateMealServings = (mealId: string, servings: number) => {
    if (servings > 0) {
        setWeeklyPlan(prev => ({...prev, [mealId]: servings}));
    } else {
        removeMealFromPlan(mealId);
    }
  };

  const removeMealFromPlan = (mealId: string) => {
    setWeeklyPlan(prev => {
      const newPlan = { ...prev };
      delete newPlan[mealId];
      return newPlan;
    });
  };

  const handleAddItem = (text: string) => {
    if (text.trim()) {
      setManualItems([...manualItems, { id: crypto.randomUUID(), text: text.trim(), completed: false }]);
    }
  };

  const toggleItemCompletion = (id: string) => {
    const updateList = (list: GroceryItem[]) => list.map(item => item.id === id ? { ...item, completed: !item.completed } : item);
    
    setManualItems(updateList);
    // Note: Generated items completion is handled in-memory via the categorizedList state,
    // as they are not persisted in local storage. This is a design choice for simplicity.
    // We update the visual state directly.
    setCategorizedList(prev => prev.map(cat => ({
        ...cat,
        items: cat.items.map(item => item.id === id ? { ...item, completed: !item.completed } : item)
    })));
  };
  
  const deleteManualItem = (id: string) => {
    setManualItems(manualItems.filter(item => item.id !== id));
  };

  const clearCompleted = () => {
    setManualItems(manualItems.filter(item => !item.completed));
  }

  const resetList = () => {
    setWeeklyPlan({});
    setManualItems([]);
  }

  return (
    <div className="p-4 space-y-6 pb-24">
      {/* Weekly Plan Section */}
      <section>
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-xl font-bold text-text-primary">Meal Plan</h2>
          <button onClick={() => setIsAddMealModalOpen(true)} className="bg-primary text-white rounded-full p-2 shadow-lg">
            <Icon name="plus" />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.keys(weeklyPlan).length > 0 ? (
                Object.entries(weeklyPlan).map(([mealId, servings]) => {
                const meal = meals.find(m => m.id === mealId);
                return meal ? (
                    <div key={mealId} className="bg-surface rounded-lg shadow p-3">
                        <div className="flex justify-between items-start">
                            <p className="font-semibold text-text-primary">{meal.name}</p>
                            <button onClick={() => removeMealFromPlan(mealId)} className="text-red-500 hover:text-red-700"><Icon name="close" className="w-5 h-5"/></button>
                        </div>
                        <div className="flex items-center gap-2 mt-2">
                            <label className="text-sm text-text-secondary">Servings:</label>
                            <input 
                                type="number" 
                                value={servings} 
                                onChange={(e) => updateMealServings(mealId, parseInt(e.target.value))}
                                className="w-16 p-1 border rounded bg-slate-50 text-sm"
                                min="1"
                            />
                        </div>
                    </div>
                ) : null;
                })
            ) : <p className="text-text-secondary text-center text-sm py-4 col-span-full">Tap '+' to add meals to your plan.</p>}
        </div>
      </section>

      {/* Grocery List Section */}
      <section>
        <div className="flex justify-between items-center mb-3">
            <h2 className="text-xl font-bold text-text-primary">Grocery List</h2>
            <div className="flex items-center gap-3">
                <button onClick={clearCompleted} className="flex items-center gap-1 text-sm text-primary font-semibold"><Icon name="refresh" className="w-4 h-4" /> Clear Completed</button>
                <button onClick={resetList} className="flex items-center gap-1 text-sm text-red-500 font-semibold"><Icon name="x-circle" className="w-4 h-4" /> Reset</button>
            </div>
        </div>
        <div className="bg-surface rounded-lg shadow p-4 space-y-4">
            {isCategorizing && <LoadingSpinner />}
            {!isCategorizing && error && <p className="text-red-500 text-center">{error}</p>}
            {!isCategorizing && categorizedList.length > 0 ? (
                categorizedList.map(category => (
                    <div key={category.category}>
                        <h3 className="font-bold text-lg text-primary border-b-2 border-primary/50 pb-1 mb-2">{category.category}</h3>
                        <ul className="space-y-2">
                            {category.items.map(item => (
                                <li key={item.id} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <input 
                                            type="checkbox" 
                                            checked={item.completed} 
                                            onChange={() => toggleItemCompletion(item.id)}
                                            className="h-5 w-5 rounded border-gray-300 text-primary focus:ring-primary"
                                        />
                                        <div>
                                            <p className={`capitalize ${item.completed ? 'line-through text-text-secondary' : 'text-text-primary'}`}>{item.text}</p>
                                            {item.mealSource && <p className="text-xs text-secondary">{item.mealSource}</p>}
                                        </div>
                                    </div>
                                    {!item.mealSource && ( // Only show trash for manual items
                                        <button onClick={() => deleteManualItem(item.id)} className="text-red-500"><Icon name="trash" className="w-5 h-5"/></button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                ))
            ) : !isCategorizing && <p className="text-text-secondary text-center py-6">Your shopping list is empty.</p>}
        </div>
      </section>
      
      {/* Modals */}
      <button onClick={() => setIsAddItemModalOpen(true)} className="fixed bottom-24 right-4 bg-secondary text-white rounded-full p-4 shadow-lg z-10">
        <Icon name="plus" />
      </button>

      {isAddMealModalOpen && <AddMealToPlanModal meals={meals} onAdd={addMealToPlan} onClose={() => setIsAddMealModalOpen(false)} />}
      {isAddItemModalOpen && <AddItemModal onAdd={handleAddItem} onClose={() => setIsAddItemModalOpen(false)} />}
    </div>
  );
};

// Add Meal to Plan Modal (Re-used from original)
const AddMealToPlanModal: React.FC<{
  meals: Meal[];
  onAdd: (mealId: string, servings: number) => void;
  onClose: () => void;
}> = ({ meals, onAdd, onClose }) => {
  const [selectedMeal, setSelectedMeal] = useState<string>(meals[0]?.id || '');
  const [servings, setServings] = useState(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMeal && servings > 0) {
      onAdd(selectedMeal, servings);
      onClose();
    }
  };

  if (meals.length === 0) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20">
        <div className="bg-surface rounded-lg shadow-xl p-6 w-full max-w-sm m-4 text-center">
            <h3 className="text-lg font-bold mb-4">No Meals Found</h3>
            <p className="text-text-secondary mb-4">Please create a meal in the 'Meals' tab before planning your week.</p>
            <button onClick={onClose} className="px-4 py-2 rounded-md bg-primary text-white">Go Back</button>
        </div>
      </div>
    );
  }
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20">
      <div className="bg-surface rounded-lg shadow-xl p-6 w-full max-w-sm m-4">
        <form onSubmit={handleSubmit}>
          <h3 className="text-lg font-bold mb-4 pb-2 border-b">Add Meal to Plan</h3>
          <div className="space-y-4">
            <div>
              <label htmlFor="meal" className="block text-sm font-medium text-text-secondary mb-1">Meal</label>
              <select id="meal" value={selectedMeal} onChange={(e) => setSelectedMeal(e.target.value)} className="w-full p-2 border rounded-md bg-slate-50" required>
                {meals.map(meal => <option key={meal.id} value={meal.id}>{meal.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="servings" className="block text-sm font-medium text-text-secondary mb-1">Number of Servings</label>
              <input id="servings" type="number" min="1" step="1" value={servings} onChange={(e) => setServings(parseInt(e.target.value))} className="w-full p-2 border rounded-md bg-slate-50" required />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-md text-text-secondary">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-md bg-primary text-white">Add to Plan</button>
          </div>
        </form>
      </div>
    </div>
  );
};

// New Add Manual Item Modal
const AddItemModal: React.FC<{
  onAdd: (text: string) => void;
  onClose: () => void;
}> = ({ onAdd, onClose }) => {
    const [text, setText] = useState('');
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onAdd(text);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-20">
            <div className="bg-surface rounded-lg shadow-xl p-6 w-full max-w-sm m-4">
                <form onSubmit={handleSubmit}>
                    <h3 className="text-lg font-bold mb-4">Add Item to List</h3>
                    <div>
                        <label htmlFor="itemText" className="block text-sm font-medium text-text-secondary mb-1">Item Name</label>
                        <input
                            id="itemText"
                            type="text"
                            value={text}
                            onChange={e => setText(e.target.value)}
                            placeholder="e.g., Paper towels"
                            className="w-full p-2 border rounded-md bg-slate-50"
                            required
                            autoFocus
                        />
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <button type="button" onClick={onClose} className="px-4 py-2 rounded-md text-text-secondary">Cancel</button>
                        <button type="submit" className="px-4 py-2 rounded-md bg-secondary text-white">Add Item</button>
                    </div>
                </form>
            </div>
        </div>
    );
};
