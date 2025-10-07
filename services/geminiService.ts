import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";

// Fix: Use process.env.API_KEY directly in the constructor.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const model = "gemini-2.5-flash";

const suggestionSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        mealName: { type: Type.STRING, description: 'The name of the meal suggestion.' },
        description: { type: Type.STRING, description: 'A brief, appealing description of the meal.' },
        calories: { type: Type.NUMBER, description: 'Estimated calories per serving.' },
        protein: { type: Type.NUMBER, description: 'Estimated grams of protein per serving.' },
        carbs: { type: Type.NUMBER, description: 'Estimated grams of carbohydrates per serving.' },
        fat: { type: Type.NUMBER, description: 'Estimated grams of fat per serving.' },
      },
      required: ["mealName", "description", "calories", "protein", "carbs", "fat"],
    },
};

const recipeSchema = {
    type: Type.OBJECT,
    properties: {
      mealName: { type: Type.STRING, description: 'The name of the generated recipe.' },
      description: { type: Type.STRING, description: 'A short description of the recipe.' },
      ingredients: {
        type: Type.ARRAY,
        items: { type: Type.STRING, description: 'e.g., "1 cup of rice" or "200g chicken breast"' }
      },
      instructions: {
        type: Type.ARRAY,
        items: { type: Type.STRING, description: 'A single step in the recipe instructions.' }
      }
    },
    required: ["mealName", "description", "ingredients", "instructions"],
};

const estimationSchema = {
    type: Type.OBJECT,
    properties: {
        mealName: { type: Type.STRING, description: 'A concise name for the meal based on the description.' },
        calories: { type: Type.NUMBER, description: 'Estimated calories for the entire meal described.' },
        protein: { type: Type.NUMBER, description: 'Estimated grams of protein for the entire meal described.' },
        carbs: { type: Type.NUMBER, description: 'Estimated grams of carbohydrates for the entire meal described.' },
        fat: { type: Type.NUMBER, description: 'Estimated grams of fat for the entire meal described.' },
    },
    required: ["mealName", "calories", "protein", "carbs", "fat"],
};

const groceryCategorySchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            category: { type: Type.STRING, description: 'The name of the grocery category (e.g., "Produce", "Meat & Seafood", "Dairy & Eggs").' },
            items: {
                type: Type.ARRAY,
                items: { type: Type.STRING, description: 'A single grocery item belonging to this category.' },
            }
        },
        required: ["category", "items"],
    }
};


export const getMealSuggestions = async (goal: 'bulking' | 'cutting'): Promise<GenerateContentResponse> => {
  const prompt = `Provide 5 meal suggestions for someone who is ${goal}. The suggestions should be high in protein. For each meal, provide a name, a brief description, and an estimation for calories, protein, carbs, and fat per serving.`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: suggestionSchema,
      temperature: 0.8,
    },
  });
  return response;
};

export const generateMealFromIngredients = async (ingredients: string): Promise<GenerateContentResponse> => {
  const prompt = `Create a simple and healthy recipe using the following ingredients: ${ingredients}. If the ingredients are insufficient, you can add 1-2 common pantry staples (like olive oil, salt, pepper).`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: recipeSchema,
      temperature: 0.7,
    },
  });
  return response;
};

export const estimateMealNutrition = async (description: string): Promise<GenerateContentResponse> => {
    const prompt = `Based on the following meal description, provide a reasonable estimate for its total nutritional content (calories, protein, carbohydrates, and fat). Also, give the meal a simple, descriptive name. The user might be describing a meal from a restaurant.
    
    Meal Description: "${description}"`;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: estimationSchema,
            temperature: 0.5,
        }
    });
    return response;
};

export const categorizeGroceryList = async (items: string[]): Promise<GenerateContentResponse> => {
    const prompt = `Categorize the following grocery list items into logical store aisles like "Produce", "Meat & Seafood", "Dairy & Eggs", "Pantry", "Frozen", "Bakery", "Beverages", "Household", and "Other".
    
    Grocery List:
    ${items.join('\n')}`;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: groceryCategorySchema,
            temperature: 0.3,
        }
    });
    return response;
};
