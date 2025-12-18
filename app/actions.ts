"use server";

import { bedrock } from "@ai-sdk/amazon-bedrock";
import { google } from "@ai-sdk/google";
import { generateObject } from "ai";
import { z } from "zod";

export type SeatStyle = {
  name: string | null;
  color?: string;
};

export const generateSeating = async (userRequest: string, members: string[], memberData?: Record<string, string>[]) => {
  try {
    // モデルの選択
    // const model = google("gemini-3-flash-preview");
    const model = bedrock("jp.anthropic.claude-haiku-4-5-20251001-v1:0");

    // gemini-3-flash
    // gemini-3-pro
    // jp.anthropic.claude-sonnet-4-5-20250929-v1:0
    // jp.anthropic.claude-haiku-4-5-20251001-v1:0,
    // jp.amazon.nova-2-lite-v1:0, jp.amazon.nova-2-sonic-v1:0

    // メンバーデータがある場合は詳細情報を、ない場合は名前のみを使用
    const memberInfo = memberData && memberData.length > 0 ? memberData : members;

    const result = await generateObject({
      model: model,
      schema: z.object({
        seats: z.array(
          z.array(
            z
              .object({
                name: z.string().nullable(),
                color: z.string().optional().describe("座席の背景色（例: pink, lightblue, yellow）"),
              })
              .nullable()
          )
        ),
      }),
      prompt: `以下の条件で座席配置を生成してください。

メンバー: ${JSON.stringify(memberInfo)}
要求: ${userRequest}

ルール:
- 各メンバーは1回だけ配置
- 全員を配置すること
- 空席はnull
- 2次元配列で行ごとに左から右へ配置

例: [
  [{"name": "田中"}, {"name": "佐藤"}],
  [{"name": "鈴木"}, null]
]`,
    });

    console.log(result);
    return { success: true, seats: result.object.seats as (SeatStyle | null)[][] };
  } catch (error) {
    console.log("Bedrock API error:", error);
    return { success: false, seats: [] as (SeatStyle | null)[][] };
  }
};
