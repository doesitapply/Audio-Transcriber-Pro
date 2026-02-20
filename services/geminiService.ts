
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Message, InsightData, IntelligenceMemory, LegalPersona, Objection, TrackedCitation } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MASTER_FORENSIC_INSTRUCTION = (persona: LegalPersona) => `
You are a top-tier ${persona === LegalPersona.FederalAppellate ? 'Federal Appellate Specialist' : 'Forensic Legal Auditor'}.
Your objective is to build a REVERSIBLE RECORD.

Focus heavily on:
1. STRUCTURAL ERRORS: Denial of counsel, biased judge, denial of public trial.
2. PLAIN ERRORS: Errors so obvious they should be corrected even without objection.
3. PRESERVATION DEFECTS: Moments where counsel failed to object to a ruling.

Format: Forensic Markdown with tactical headers.
`;

export const chatAboutTranscript = async (transcript: string, history: Message[]): Promise<{ text: string, groundingChunks: any[] }> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: [
      { role: 'user', parts: [{ text: `RECORD:\n${transcript}\n\nQUERY: ${history[history.length - 1].text}` }] }
    ],
    config: {
      tools: [{ googleSearch: {} }],
      systemInstruction: "You are an Appellate Law Expert. Use Google Search to verify any case law or statutes mentioned. If a citation is misquoted or overruled, point it out immediately with a link to the correct source."
    }
  });

  return {
    text: response.text || "",
    groundingChunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
};

export const generateBriefingAudio = async (brief: string): Promise<string> => {
  const cleanBrief = brief.replace(/[#*`]/g, '').substring(0, 2000);
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: `Strategic Briefing for Counsel. Listen carefully to the following tactical analysis: ${cleanBrief}` }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });
  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
};

export const auditCitations = async (transcript: string): Promise<TrackedCitation[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Extract all case law citations from this transcript. Verify them. Transcript: ${transcript}`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            citation: { type: Type.STRING },
            status: { type: Type.STRING, enum: ['verified', 'warning'] },
            sourceUrl: { type: Type.STRING },
            note: { type: Type.STRING }
          },
          required: ['citation', 'status']
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
};

export const generateInsights = async (text: string): Promise<InsightData> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Analyze court record for Reversal Probability and Structural Errors. Transcript: ${text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          metrics: {
            type: Type.OBJECT,
            properties: {
              constitutionalRisk: { type: Type.NUMBER },
              proceduralIntegrity: { type: Type.NUMBER },
              tensionLevel: { type: Type.NUMBER },
              reversalProbability: { type: Type.NUMBER }
            }
          },
          timeline: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                timestamp: { type: Type.STRING },
                description: { type: Type.STRING },
                type: { type: Type.STRING, enum: ['ruling', 'objection', 'argument', 'procedure', 'error'] }
              }
            }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || "{}");
};

// Updated signature to handle persona and contextPatterns
export const summarizeText = async (text: string, persona: LegalPersona, contextPatterns: string = ""): Promise<string> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `${MASTER_FORENSIC_INSTRUCTION(persona)}\n${contextPatterns ? `CONTEXT: ${contextPatterns}\n` : ''}RECORD: ${text}`,
    config: {
        systemInstruction: "Synthesize a 'Strategic Reversal Memo'. Focus on where the judge 'stepped in it' legally."
    }
  });
  return response.text || "";
};

// Updated signature to handle contextPatterns
export const analyzeLegalText = async (text: string, contextPatterns: string = ""): Promise<string> => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `${contextPatterns ? `CONTEXT: ${contextPatterns}\n` : ''}Perform a Constitutional Audit. Look for 'Structural Error' and 'Plain Error'. RECORD: ${text}`
    });
    return response.text || "";
};

export const transcribeAudio = async (
    mediaBlob: Blob,
    onProgress: (p: { value: number; message: string }) => void
  ): Promise<string> => {
    const reader = new FileReader();
    const base64Promise = new Promise<string>((resolve) => {
      reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
      reader.readAsDataURL(mediaBlob);
    });
    
    onProgress({ value: 30, message: 'Encoding Forensic Stream...' });
    const mediaData = await base64Promise;
    
    onProgress({ value: 60, message: 'Executing Diarization...' });
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        role: 'user',
        parts: [
          { inlineData: { mimeType: mediaBlob.type || 'audio/webm', data: mediaData } },
          { text: `Transcribe verbatim with [MM:SS] timestamps. Identify all speakers and use bluebook citation formatting.` }
        ]
      }
    });
    return response.text || "";
};

// Added missing refineTranscriptionSegment function
export const refineTranscriptionSegment = async (text: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Clean up this transcription segment, fix typos and improve readability while keeping it verbatim legal record: ${text}`
    });
    return response.text || text;
};

// Added missing correctTranscription function
export const correctTranscription = async (transcript: string, corrections: { find: string; replace: string }[]): Promise<string> => {
    const correctionStr = corrections.map(c => `Replace "${c.find}" with "${c.replace}"`).join(', ');
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Apply these corrections to the transcript: ${correctionStr}. TRANSCRIPT: ${transcript}`
    });
    return response.text || transcript;
};

// Added missing extractEntities function
export const extractEntities = async (text: string): Promise<any[]> => {
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Extract legal entities (Judge, Attorney, Defendant, Witness) from this transcript as JSON. Transcript: ${text}`,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING },
                        role: { type: Type.STRING },
                        notes: { type: Type.STRING }
                    },
                    required: ['name', 'role']
                }
            }
        }
    });
    return JSON.parse(response.text || "[]");
};

// Added missing detectObjections function
export const detectObjections = async (text: string): Promise<Objection[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Detect potential legal objections or procedural errors in this transcript snippet. Output as JSON. Snippet: ${text}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            type: { type: Type.STRING },
            description: { type: Type.STRING },
            severity: { type: Type.STRING, enum: ['low', 'med', 'high'] },
            timestamp: { type: Type.STRING },
            basis: { type: Type.STRING }
          },
          required: ['id', 'type', 'description', 'severity']
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
};

export const decodeBase64 = (base64: string) => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
};

export const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
};

export const learnFromTranscript = async (transcript: string, memory: IntelligenceMemory): Promise<IntelligenceMemory> => {
    return memory; // Placeholder for simplified update logic
};
