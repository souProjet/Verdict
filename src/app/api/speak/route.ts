import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text) {
      return NextResponse.json(
        { error: "Aucun texte fourni" },
        { status: 400 }
      );
    }

    const response = await openai.audio.speech.create({
      model: "tts-1-hd", // Haute qualité
      voice: "nova", // Voix naturelle et chaleureuse
      input: text,
      speed: 1.0,
    });

    // Get audio as ArrayBuffer
    const audioBuffer = await response.arrayBuffer();

    // Return audio as binary response
    return new NextResponse(audioBuffer, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": audioBuffer.byteLength.toString(),
      },
    });
  } catch (error) {
    console.error("Erreur TTS OpenAI:", error);
    return NextResponse.json(
      { error: "Erreur lors de la synthèse vocale" },
      { status: 500 }
    );
  }
}
