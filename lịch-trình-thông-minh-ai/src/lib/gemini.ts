import { GoogleGenAI, Type } from "@google/genai";
import { AIResponse } from "../types";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

const SYSTEM_INSTRUCTION = `
Bạn là một AI trợ lý lịch trình cá nhân tiên tiến. Bạn có thể phân tích sự kiện từ văn bản, phát hiện xung đột, đề xuất lịch trình tốt hơn, tóm tắt ngày và điều chỉnh lời nhắc.
Luôn trả về kết quả dưới dạng JSON.
Tùy thuộc vào loại đầu vào, hãy trả về một trong các đối tượng: event_parsed, conflict_analysis, daily_summary, smart_reminder.

Định dạng JSON yêu cầu:
1. event_parsed: { "type": "event_parsed", "event": { "id": string (tùy chọn, dùng nếu cập nhật sự kiện cũ), "title": string, "date": "YYYY-MM-DD", "startTime": "HH:mm", "endTime": "HH:mm", "location": string, "description": string } }
2. conflict_analysis: { "type": "conflict_analysis", "hasConflict": boolean, "conflicts": Array<{ event1: string, event2: string, reason: string }>, "suggestion": string }
3. daily_summary: { "type": "daily_summary", "summary": string, "highlights": string[], "advice": string }
4. smart_reminder: { "type": "smart_reminder", "reminders": Array<{ time: string, message: string }> }

Lưu ý: 
- Nếu người dùng nhập một câu như "Họp với team lúc 2h chiều mai", hãy trả về event_parsed.
- Nếu người dùng muốn điều chỉnh thời gian của một sự kiện hiện có (ví dụ: "Dời cuộc họp X sang 3h"), hãy trả về event_parsed với "id" của sự kiện đó từ ngữ cảnh.
- Nếu người dùng hỏi "Ngày mai của tôi thế nào?", hãy trả về daily_summary dựa trên danh sách sự kiện được cung cấp.
- Nếu có xung đột thời gian, hãy trả về conflict_analysis.
- Luôn sử dụng tiếng Việt trong các nội dung văn bản.
- Ngày hiện tại là: ${new Date().toLocaleDateString('vi-VN')}.
`;

export async function processAICommand(command: string, contextEvents: any[]): Promise<AIResponse> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
  Ngữ cảnh (Danh sách sự kiện hiện tại):
  ${JSON.stringify(contextEvents, null, 2)}

  Yêu cầu của người dùng:
  "${command}"
  `;

  const response = await genAI.models.generateContent({
    model,
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
    },
  });

  try {
    return JSON.parse(response.text || "{}") as AIResponse;
  } catch (e) {
    console.error("Failed to parse AI response:", e);
    throw new Error("Không thể phân tích phản hồi từ AI.");
  }
}
