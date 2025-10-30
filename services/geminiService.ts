import { GoogleGenAI, Modality } from "@google/genai";

type OperationMode = 'tingkatkan' | 'restorasi' | 'warnai';

// Utility to convert a File object to a base64 string
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        // Result looks like "data:image/jpeg;base64,LzlqLzRBQ...". We only want the part after the comma.
        resolve(reader.result.split(',')[1]);
      } else {
        reject(new Error('Gagal membaca file sebagai data URL.'));
      }
    };
    reader.onerror = error => reject(error);
  });
};

export const enhanceImage = async (imageFile: File, mode: OperationMode): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API key not found in environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const base64Data = await fileToBase64(imageFile);
  const mimeType = imageFile.type;

  if (!mimeType.startsWith('image/')) {
    throw new Error("Invalid file type. Please upload an image.");
  }
  
  let prompt = '';
  switch (mode) {
    case 'restorasi':
      prompt = `Ubah foto lama dan rusak ini menjadi potret modern berkualitas studio. Hilangkan semua goresan dan noda, pertajam detailnya secara dramatis, dan berikan warna yang hidup dan alami.`;
      break;
    case 'warnai':
      prompt = `Berikan warna yang realistis dan alami pada foto hitam putih ini, pertahankan semua detail aslinya.`;
      break;
    case 'tingkatkan':
    default:
      prompt = `Tingkatkan resolusi foto ini menjadi kualitas Ultra HD. Pertajam semua detail dan hilangkan noise, jaga agar konten dan warna asli tidak berubah.`;
      break;
  }


  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
        {
          text: prompt,
        },
      ],
    },
    config: {
      responseModalities: [Modality.IMAGE],
    },
  });

  if (!response.candidates || response.candidates.length === 0) {
    if (response.promptFeedback && response.promptFeedback.blockReason) {
      const reason = response.promptFeedback.blockReason;
      let friendlyMessage = `Permintaan diblokir karena alasan keamanan (${reason}).`;
      if (reason === 'SAFETY') {
        friendlyMessage = "Gambar Anda tidak dapat diproses karena melanggar kebijakan keamanan. Silakan coba gambar lain.";
      }
      throw new Error(friendlyMessage);
    }
    throw new Error("API tidak memberikan respons yang valid. Coba lagi nanti.");
  }

  const candidate = response.candidates[0];

  if (candidate.finishReason && candidate.finishReason !== 'STOP') {
      if (candidate.finishReason === 'NO_IMAGE') {
        throw new Error("AI tidak dapat menghasilkan gambar untuk permintaan ini. Coba gunakan gambar lain atau ubah mode.");
      }
      throw new Error(`Proses AI berhenti secara tidak terduga: ${candidate.finishReason}.`);
  }
  
  if (!candidate.content || !candidate.content.parts) {
      throw new Error("Respons dari AI tidak berisi konten gambar.");
  }

  for (const part of candidate.content.parts) {
    if (part.inlineData && part.inlineData.data) {
      return part.inlineData.data;
    }
  }

  throw new Error("Tidak ada data gambar yang ditemukan dalam respons API.");
};