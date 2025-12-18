"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { GoogleGenAI } from "@google/genai";

// Types for extracted addresses
export interface ExtractedAddress {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  fullAddress: string;
}

export interface GooglePlaceResult {
  display_name: string;
  lat: string;
  lon: string;
  type: string;
  place_id?: string;
  name?: string;
}

export interface MatchedAddress extends ExtractedAddress {
  googlePlace?: GooglePlaceResult;
  matchConfidence?: "high" | "medium" | "low";
  matchReasoning?: string;
}

// Schema for address extraction
const ADDRESS_EXTRACTION_SCHEMA = {
  type: "object" as const,
  properties: {
    addresses: {
      type: "array" as const,
      items: {
        type: "object" as const,
        properties: {
          street: {
            type: "string" as const,
            description: "Street address including number (e.g., '2017 Belmont St')",
          },
          city: {
            type: "string" as const,
            description: "City name (e.g., 'Ashland')",
          },
          state: {
            type: "string" as const,
            description: "State abbreviation (e.g., 'KY')",
          },
          zip: {
            type: "string" as const,
            description: "ZIP code (e.g., '41101')",
          },
          fullAddress: {
            type: "string" as const,
            description: "Complete address formatted as: street, city state, zip",
          },
        },
        required: ["fullAddress"],
      },
      description: "Array of all addresses found in the screenshot",
    },
  },
  required: ["addresses"],
};

const ADDRESS_EXTRACTION_PROMPT = `Extract ALL addresses from this screenshot.

For each address found, extract:
- street: The street address with number (e.g., "2017 Belmont St")
- city: The city name (e.g., "Ashland")
- state: The state abbreviation (e.g., "KY")
- zip: The ZIP code (e.g., "41101")
- fullAddress: Format as "street, city state, zip" (e.g., "2017 Belmont St, Ashland KY, 41101")

Look for addresses anywhere in the image - delivery addresses, business locations, return addresses, location markers, navigation screenshots, etc.

Return ALL addresses found. If no addresses are found, return an empty array.`;

// Schema for address matching response
const ADDRESS_MATCHING_SCHEMA = {
  type: "object" as const,
  properties: {
    matchedIndex: {
      type: "number" as const,
      description:
        "The 0-based index of the best matching place from the search results, or -1 if no good match found",
    },
    confidence: {
      type: "string" as const,
      enum: ["high", "medium", "low"],
      description: "Confidence level of the match",
    },
    reasoning: {
      type: "string" as const,
      description: "Brief explanation of why this match was selected",
    },
  },
  required: ["matchedIndex", "confidence"],
};

/**
 * Search Google Places API for an address
 */
async function searchGooglePlaces(
  query: string,
  apiKey: string,
  lat?: number,
  lon?: number
): Promise<GooglePlaceResult[]> {
  const params = new URLSearchParams({
    query,
    key: apiKey,
  });

  if (lat && lon) {
    params.append("location", `${lat},${lon}`);
    params.append("radius", "50000"); // 50km radius
  }

  const response = await fetch(
    `https://maps.googleapis.com/maps/api/place/textsearch/json?${params}`
  );

  if (!response.ok) {
    console.error("Google Places API error:", await response.text());
    return [];
  }

  const data = await response.json();

  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
    console.error("Google Places API status:", data.status);
    return [];
  }

  return (data.results || []).slice(0, 5).map((place: any) => ({
    display_name: place.formatted_address,
    lat: String(place.geometry.location.lat),
    lon: String(place.geometry.location.lng),
    type: place.types?.[0] || "address",
    place_id: place.place_id,
    name: place.name,
  }));
}

/**
 * Match an extracted address to the best Google Places result using Gemini
 */
async function matchAddressToGooglePlace(
  ai: GoogleGenAI,
  extractedAddress: ExtractedAddress,
  googleResults: GooglePlaceResult[]
): Promise<{
  matchedPlace: GooglePlaceResult | null;
  confidence?: string;
  reasoning?: string;
}> {
  if (!googleResults || googleResults.length === 0) {
    return { matchedPlace: null };
  }

  // If only one result, return it with high confidence
  if (googleResults.length === 1) {
    return {
      matchedPlace: googleResults[0],
      confidence: "high",
      reasoning: "Only one result returned from Google Places",
    };
  }

  // Format search results for the prompt
  const formattedResults = googleResults
    .map((place, index) => {
      return `${index}. ${place.display_name}
   - Place ID: ${place.place_id || "N/A"}
   - Type: ${place.type}
   - Coordinates: ${place.lat}, ${place.lon}`;
    })
    .join("\n\n");

  const prompt = `You are matching an address extracted from a screenshot to Google Places search results.

EXTRACTED ADDRESS:
- Street: ${extractedAddress.street || "N/A"}
- City: ${extractedAddress.city || "N/A"}
- State: ${extractedAddress.state || "N/A"}
- ZIP: ${extractedAddress.zip || "N/A"}
- Full Address: ${extractedAddress.fullAddress}

GOOGLE PLACES RESULTS (${googleResults.length} results):
${formattedResults}

TASK:
Find the best matching place from the results above. Consider:
- Street number and name matching
- City and state matching
- ZIP code matching (if available)
- Overall address similarity

Return:
- matchedIndex: The 0-based index of the best match, or -1 if no good match
- confidence: "high" if very confident, "medium" if somewhat confident, "low" if uncertain
- reasoning: Brief explanation of your choice`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: ADDRESS_MATCHING_SCHEMA,
        temperature: 0,
      },
    });

    // Parse response
    const responseText = response.text || "";
    let jsonText = responseText.trim();
    if (jsonText.startsWith("```json")) {
      jsonText = jsonText.replace(/^```json\s*/, "").replace(/\s*```$/, "");
    } else if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```\s*/, "").replace(/\s*```$/, "");
    }

    const parsed = JSON.parse(jsonText);

    if (parsed.matchedIndex >= 0 && parsed.matchedIndex < googleResults.length) {
      return {
        matchedPlace: googleResults[parsed.matchedIndex],
        confidence: parsed.confidence,
        reasoning: parsed.reasoning,
      };
    }

    return {
      matchedPlace: null,
      confidence: parsed.confidence,
      reasoning: parsed.reasoning,
    };
  } catch (error) {
    console.error("Error matching address:", error);
    // Fallback: return first result with low confidence
    return {
      matchedPlace: googleResults[0],
      confidence: "low",
      reasoning: "Fallback to first result due to matching error",
    };
  }
}

/**
 * Extract addresses from a screenshot using Gemini Vision
 */
export const extractAddressesFromScreenshot = action({
  args: {
    screenshot: v.string(), // Base64 encoded image
    validateWithGoogle: v.optional(v.boolean()),
    lat: v.optional(v.number()),
    lon: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<{
    success: boolean;
    addresses: MatchedAddress[];
    count: number;
    error?: string;
  }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Not authenticated");
    }

    const geminiApiKey = process.env.GEMINI_API_KEY;
    const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;

    if (!geminiApiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not set");
    }

    const { screenshot, validateWithGoogle = true, lat, lon } = args;

    if (!screenshot) {
      return {
        success: false,
        addresses: [],
        count: 0,
        error: "Missing screenshot",
      };
    }

    try {
      const ai = new GoogleGenAI({ apiKey: geminiApiKey });

      // Remove data URL prefix if present
      let imageData = screenshot;
      let mimeType = "image/png";
      if (screenshot.startsWith("data:")) {
        const match = screenshot.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          mimeType = match[1];
          imageData = match[2];
        }
      }

      // Step 1: Extract addresses from screenshot using Gemini
      const extractionResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: imageData,
                },
              },
              { text: ADDRESS_EXTRACTION_PROMPT },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: ADDRESS_EXTRACTION_SCHEMA,
          temperature: 0,
        },
      });

      // Parse extraction response
      let extractionText = extractionResponse.text || "";
      if (extractionText.startsWith("```json")) {
        extractionText = extractionText.replace(/^```json\s*/, "").replace(/\s*```$/, "");
      } else if (extractionText.startsWith("```")) {
        extractionText = extractionText.replace(/^```\s*/, "").replace(/\s*```$/, "");
      }

      const extractedData = JSON.parse(extractionText);
      const extractedAddresses: ExtractedAddress[] = extractedData.addresses || [];

      if (extractedAddresses.length === 0) {
        return {
          success: true,
          addresses: [],
          count: 0,
        };
      }

      // Step 2: Optionally validate/enrich with Google Places
      let finalAddresses: MatchedAddress[] = extractedAddresses;

      if (validateWithGoogle && googleMapsApiKey) {
        finalAddresses = await Promise.all(
          extractedAddresses.map(async (address) => {
            try {
              // Search Google Places for this address
              const googleResults = await searchGooglePlaces(
                address.fullAddress,
                googleMapsApiKey,
                lat,
                lon
              );

              if (googleResults.length === 0) {
                return { ...address, googlePlace: undefined };
              }

              // Use Gemini to find the best match
              const matchResult = await matchAddressToGooglePlace(
                ai,
                address,
                googleResults
              );

              return {
                ...address,
                googlePlace: matchResult.matchedPlace || undefined,
                matchConfidence: matchResult.confidence as
                  | "high"
                  | "medium"
                  | "low"
                  | undefined,
                matchReasoning: matchResult.reasoning,
              };
            } catch (error) {
              console.error(
                `Error matching address "${address.fullAddress}":`,
                error
              );
              return { ...address };
            }
          })
        );
      }

      return {
        success: true,
        addresses: finalAddresses,
        count: finalAddresses.length,
      };
    } catch (error) {
      console.error("Error extracting addresses:", error);
      return {
        success: false,
        addresses: [],
        count: 0,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
});
