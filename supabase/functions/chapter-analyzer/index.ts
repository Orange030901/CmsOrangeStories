import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\\s+/i, "");
    if (!token) return reply({ error: "Authentication required" }, 401);
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!supabaseUrl || !anonKey) return reply({ error: "Supabase environment is incomplete" }, 500);
    if (!openaiKey) return reply({ error: "AI_NOT_CONFIGURED: Add OPENAI_API_KEY to Supabase Edge Function secrets." }, 503);
    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user) return reply({ error: "Invalid session" }, 401);
    const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", userData.user.id).single();
    if (profileError || !["Admin", "Editor"].includes(profile?.role || "")) return reply({ error: "Only Admin or Editor can use chapter analysis" }, 403);
    const body = await req.json();
    const title = String(body?.title || "").slice(0, 300);
    const content = String(body?.content || "").slice(0, 60000);
    if (!content.trim()) return reply({ error: "Content is empty" }, 400);
    const prompt = [
      "Tách văn bản truyện thành các chương có thật. Chỉ trả JSON object đúng schema {chapters:[{chapter_number:number,title:string,content:string}], explanation:string, warnings:string[]}.",
      "Chỉ tách ở ranh giới chương có căn cứ; không tự bịa tiêu đề, không bỏ sót đoạn, không viết lại hoặc tóm tắt nội dung.",
      "Giữ nguyên thứ tự và toàn bộ nội dung gốc. Nếu không có ranh giới đáng tin cậy, trả chapters=[] và nêu lý do trong warnings.",
      "Nhận diện Chapter 1: TITLE, Chapter 1 — TITLE, Chương 1: TIÊU ĐỀ, CHƯƠNG 1.",
      `Tiêu đề truyện: ${title || "(chưa đặt tiêu đề)"}`,
      "VĂN BẢN GỐC:", content,
    ].join("\n\n");
    const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${openaiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4o-mini", temperature: 0.1, max_tokens: 16000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "Bạn là công cụ biên tập cấu trúc chương. Chỉ trả JSON hợp lệ, không thêm markdown." },
          { role: "user", content: prompt },
        ],
      }),
    });
    const result = await aiResponse.json();
    if (!aiResponse.ok) return reply({ error: result?.error?.message || "OpenAI request failed" }, aiResponse.status);
    let parsed: any;
    try { parsed = JSON.parse(result?.choices?.[0]?.message?.content || "{}"); }
    catch { return reply({ error: "AI trả về JSON không hợp lệ. Hãy thử lại với nội dung ngắn hơn." }, 502); }
    const chapters = Array.isArray(parsed?.chapters) ? parsed.chapters
      .filter((chapter: any) => chapter && String(chapter.content || "").trim())
      .map((chapter: any, index: number) => ({
        chapter_number: Number.isFinite(Number(chapter.chapter_number)) ? Number(chapter.chapter_number) : index + 1,
        title: String(chapter.title || `Chương ${index + 1}`).slice(0, 300),
        content: String(chapter.content || ""),
      })) : [];
    const warnings = Array.isArray(parsed?.warnings) ? parsed.warnings.map((x: unknown) => String(x).slice(0, 500)).slice(0, 20) : [];
    const returnedChars = chapters.reduce((sum: number, chapter: any) => sum + chapter.content.length, 0);
    if (chapters.length && content.length > 1500 && returnedChars < content.length * 0.7) warnings.push("AI có thể chưa giữ đủ toàn bộ văn bản. Hãy rà soát nội dung từng chương trước khi lưu.");
    return reply({ chapters, explanation: String(parsed?.explanation || "Đã phân tích nội dung."), warnings, model: "gpt-4o-mini" });
  } catch (error) {
    console.error("chapter-analyzer error", error);
    return reply({ error: error instanceof Error ? error.message : "Unexpected server error" }, 500);
  }
});