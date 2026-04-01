import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { frames, platforms, vibe, extra, lang } = await req.json();

    if (!frames || !Array.isArray(frames) || frames.length === 0) {
      return NextResponse.json({ error: "No frames provided" }, { status: 400 });
    }

    const outputLang = lang === "th" ? "ภาษาไทย" : "English";
    const plat = platforms?.length ? platforms.join(", ") : "TikTok, Instagram Reels, YouTube";
    const vb = vibe || (lang === "th" ? "ไลฟ์สไตล์" : "Lifestyle");

    // Build image blocks from base64 frames
    const imageBlocks: Anthropic.ImageBlockParam[] = frames.map((b64: string) => ({
      type: "image",
      source: {
        type: "base64",
        media_type: "image/jpeg",
        data: b64.includes(",") ? b64.split(",")[1] : b64,
      },
    }));

    const textBlock: Anthropic.TextBlockParam = {
      type: "text",
      text: `You are an expert viral content strategist with deep knowledge of social media trends in 2025.

The images above are frames from a creator's video (extracted every 2-3 seconds).

Creator info:
- Platforms: ${plat}
- Content vibe: ${vb}
${extra ? `- Context: ${extra}` : ""}

Do 3 things:
1. List 3 trending hook patterns effective on ${plat} for "${vb}" content — include pattern name and psychological reason.
2. Analyze the frames: summarize the video and describe 3 key scenes.
3. Write 3 powerful hooks combining the trending patterns with what you see in the footage.

Reply ONLY with valid JSON (no markdown, no text outside JSON). All human-readable text in ${outputLang}:
{
  "trend_insights": [
    "Pattern name: reason why it works psychologically",
    "Pattern 2",
    "Pattern 3"
  ],
  "video_summary": "what this video is about (1-2 sentences)",
  "scenes": [
    {"frame_index": 0, "description": "what is shown"},
    {"frame_index": 3, "description": "what is shown"},
    {"frame_index": 7, "description": "what is shown"}
  ],
  "hooks": [
    {
      "text": "hook referencing actual footage + trending pattern",
      "trend_ref": "Pattern: name",
      "tip": "why this hook works for this specific video"
    },
    {
      "text": "hook 2 with different angle",
      "trend_ref": "Pattern: name",
      "tip": "why this works"
    },
    {
      "text": "hook 3 using number, question, or cliffhanger",
      "trend_ref": "Pattern: name",
      "tip": "why this works"
    }
  ],
  "opening_style": {
    "name": "style name",
    "description": "2-3 sentences about opening style suited to this footage and platforms",
    "steps": ["editing step 1", "editing step 2", "editing step 3"]
  }
}`,
    };

    const response = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 2000,
      messages: [{ role: "user", content: [...imageBlocks, textBlock] }],
    });

    const raw = response.content.find((b) => b.type === "text")?.text ?? "";
    let parsed;
    try {
      parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
    } catch {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) parsed = JSON.parse(match[0]);
      else throw new Error("Could not parse AI response as JSON");
    }

    return NextResponse.json(parsed);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("Analyze error:", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
