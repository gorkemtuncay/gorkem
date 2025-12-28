
import { GoogleGenAI } from "@google/genai";
import { Dealer } from "../types";

export const analyzeDistribution = async (dealers: Dealer[]): Promise<string> => {
  if (dealers.length === 0) return "Henüz analiz edilecek bayi verisi bulunmamaktadır.";
  
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const dealerSummary = dealers.map(d => `${d.name}: ${d.city} (${d.selectedDistricts.join(', ')})`).join('\n');

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Aşağıdaki bayi dağılım listesini analiz et. Hangi bölgelerde yoğunlaşma var, hangi önemli ilçeler boş kalmış olabilir? Önerilerini maddeler halinde Türkçe olarak yaz.\n\n${dealerSummary}`,
      config: {
        temperature: 0.7,
        systemInstruction: "Sen bir kıdemli satış ve operasyon analiz uzmanısın. Bayi bölgelerini inceleyip verimlilik önerileri sunarsın."
      }
    });

    return response.text || "Analiz raporu oluşturulamadı.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Analiz sırasında bir hata oluştu. Lütfen tekrar deneyin.";
  }
};
