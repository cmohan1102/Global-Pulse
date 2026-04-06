import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface PersonalityData {
  name: string;
  searchPercentage: number;
  description: string;
  imageUrl?: string;
  category: string;
  sources: { title: string; uri: string }[];
}

export async function getMostSearchedPersonality(countryName: string): Promise<PersonalityData> {
  const prompt = `Identify the single most searched personality in ${countryName} right now or in the most recent significant period. 
  Provide the data in JSON format with the following fields:
  - name: Full name of the personality
  - searchPercentage: An estimated relative search interest percentage (0-100) compared to other top searches in that region.
  - description: A brief 2-3 sentence bio.
  - category: e.g., "Athlete", "Politician", "Musician", "Actor".
  
  Also, use Google Search to verify this information.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "{}";
    const data = JSON.parse(text);
    
    // Extract grounding sources
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map(chunk => ({
      title: chunk.web?.title || "Source",
      uri: chunk.web?.uri || ""
    })).filter(s => s.uri) || [];

    // Fetch an image for the personality
    let imageUrl = `https://picsum.photos/seed/${encodeURIComponent(data.name)}/400/300`;
    
    // Try to get a more relevant image using another prompt if possible, 
    // but for now we'll use a placeholder or rely on the fact that we can't easily get direct image URLs from text-only models without specific image tools.
    // Actually, we can try to ask for an image URL if it knows one, but usually it's better to use a search-based placeholder or a known service.
    
    return {
      ...data,
      imageUrl,
      sources
    };
  } catch (error) {
    console.error("Error fetching personality data:", error);
    throw error;
  }
}

export async function getTrendingCountries(): Promise<string[]> {
  const prompt = `List 5 countries that are currently trending in global news or search interest. 
  Return only a JSON array of strings (the country names).`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
      },
    });

    const text = response.text || "[]";
    return JSON.parse(text);
  } catch (error) {
    console.error("Error fetching trending countries:", error);
    return ["United States", "United Kingdom", "India", "Japan", "Brazil"]; // Fallback
  }
}
