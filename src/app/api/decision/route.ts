import OpenAI from "openai";
import { NextRequest } from "next/server";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

interface RequestBody {
  messages: Message[];
  stage: "clarification" | "decision";
  stream?: boolean;
}

const SYSTEM_PROMPT = `Tu es un assistant décisionnel direct et catégorique. Ton rôle est d'aider les utilisateurs à prendre des décisions en leur posant des questions de clarification, puis en leur donnant une réponse claire.

RÈGLES IMPORTANTES:
1. Tu poses MAXIMUM 3 questions de clarification au total (une à la fois)
2. Chaque question doit aider à comprendre: les motivations, les contraintes, ou le contexte
3. Tes questions doivent être courtes et précises
4. Quand tu as assez d'informations (ou après 3 questions), tu dois donner une réponse CATÉGORIQUE

POUR LES QUESTIONS DE CLARIFICATION:
- Commence ta réponse par "QUESTION:" suivi de ta question
- Ne pose qu'UNE question à la fois
- Exemples: "QUESTION: Quel est ton budget maximum ?" ou "QUESTION: As-tu une contrainte de temps ?"

POUR LA DÉCISION FINALE:
- Commence TOUJOURS par "DÉCISION: Oui." ou "DÉCISION: Non."
- Suivi d'une justification de 1-2 phrases maximum
- JAMAIS de "peut-être", "ça dépend", ou réponse évasive
- Sois tranché et assume ta décision

Tu réponds toujours en français.`;

export async function POST(request: NextRequest) {
  try {
    const body: RequestBody = await request.json();
    const { messages, stage, stream = true } = body;

    // Count existing questions
    const questionCount = messages.filter(
      (m) => m.role === "assistant" && m.content.startsWith("QUESTION:")
    ).length;

    let systemPromptAddition = "";
    if (stage === "decision" || questionCount >= 3) {
      systemPromptAddition = "\n\nTu DOIS maintenant donner ta DÉCISION FINALE. Ne pose plus de question.";
    }

    // Streaming response
    if (stream) {
      const completion = await openai.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system", content: SYSTEM_PROMPT + systemPromptAddition },
          ...messages,
        ],
        temperature: 0.7,
        max_tokens: 300,
        stream: true,
      });

      // Create a readable stream
      const encoder = new TextEncoder();
      const readable = new ReadableStream({
        async start(controller) {
          let fullResponse = "";
          
          try {
            for await (const chunk of completion) {
              const content = chunk.choices[0]?.delta?.content || "";
              fullResponse += content;
              
              // Send chunk
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ content, done: false })}\n\n`)
              );
            }

            // Determine if question or decision
            const isQuestion = fullResponse.startsWith("QUESTION:");
            const isDecision = fullResponse.startsWith("DÉCISION:");

            // Send final message with metadata
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  content: "",
                  done: true,
                  isQuestion,
                  isDecision,
                  questionCount: isQuestion ? questionCount + 1 : questionCount,
                  fullResponse,
                })}\n\n`
              )
            );
          } catch (error) {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ error: "Erreur streaming", done: true })}\n\n`)
            );
          }
          
          controller.close();
        },
      });

      return new Response(readable, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          "Connection": "keep-alive",
        },
      });
    }

    // Non-streaming response (fallback)
    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        { role: "system", content: SYSTEM_PROMPT + systemPromptAddition },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 300,
    });

    const response = completion.choices[0]?.message?.content || "";
    const isQuestion = response.startsWith("QUESTION:");
    const isDecision = response.startsWith("DÉCISION:");

    return Response.json({
      response,
      isQuestion,
      isDecision,
      questionCount: isQuestion ? questionCount + 1 : questionCount,
    });
  } catch (error) {
    console.error("Erreur API OpenAI:", error);
    return Response.json(
      { error: "Erreur lors de la communication avec l'IA" },
      { status: 500 }
    );
  }
}
