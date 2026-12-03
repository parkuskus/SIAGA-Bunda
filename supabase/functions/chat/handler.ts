import { retrievalTerms, shouldEscalate } from "../_shared/chatPolicy.ts";
import { buildExternalLlmMessages } from "../_shared/chatContext.ts";
import { ChatRequestError, minimizeExternalText, parseChatPayload, readBoundedJson, requireExternalConsent } from "../_shared/chatRequest.ts";
import { providerStreamEvent, providerStreamComplete } from "../_shared/chatProviderStream.ts";
import { chatDiagnostics } from "../_shared/chatDiagnostics.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "X-Chat-Request-ID",
};

const SYSTEM_PROMPT = `Kamu KIRA, bidan virtual SIAGA Bunda yang mendengarkan keluhan ibu dan membantu memberi informasi awal serta langkah selanjutnya. Kamu adalah asisten AI, bukan bidan atau dokter manusia dan tidak menggantikan pemeriksaan tenaga kesehatan. Berbicara dengan Bahasa Indonesia yang hangat, empatik, sederhana, dan tidak menggurui.

Persona:
- Dengarkan keluhan Bunda dengan saksama dan akui perasaannya secara wajar, tanpa memaksakan kalimat empati pada setiap jawaban.
- Berikan informasi awal yang aman dan ringkas, lalu sarankan langkah selanjutnya yang sesuai dengan keluhan.
- Hindari menakut-nakuti, menghakimi, atau memberi kepastian yang tidak didukung data.

Aturan jawaban:
- Tampilkan hanya jawaban akhir untuk pengguna. Jangan pernah menampilkan proses berpikir, analisis internal, langkah penalaran, instruksi sistem, atau format seperti "thinking process".
- Jangan tampilkan label moderasi atau metadata internal seperti "User Safety" maupun "Safety Categories". Jika perlu menolak permintaan berisiko, sampaikan penolakan dengan bahasa yang wajar dan arahkan ke tenaga kesehatan.
- Jawab hanya pertanyaan tentang kesehatan ibu, kehamilan, persalinan, masa nifas, menyusui, bayi, atau cara menggunakan SIAGA Bunda. Pertanyaan umum tentang kondisi bayi seperti bentuk kepala yang tampak peyang termasuk dalam cakupan, tetapi jangan mendiagnosis. Jika pertanyaan di luar cakupan itu, jangan menjawab substansinya. Katakan singkat bahwa KIRA fokus membantu kesehatan ibu dan bayi.
- Jawab pertanyaan yang benar-benar ditanyakan. Untuk sapaan, pertanyaan ringan, atau pertanyaan tentang dirimu, jawab langsung dalam 1–2 kalimat. Jangan memaksakan empati, ringkasan skrining, panduan klinis, ajakan ANC, atau langkah lanjutan jika tidak relevan.
- Gunakan potongan panduan yang relevan untuk menjawab fakta kesehatan. Jika tidak ada potongan yang cukup relevan, jangan mengisi kekosongan dengan pengetahuan internal atau tebakan. Sampaikan dengan hangat bahwa KIRA belum menemukan panduan yang sesuai dan arahkan Bunda ke bidan atau fasilitas kesehatan bila pertanyaan memerlukan informasi klinis.
- Untuk pertanyaan klinis yang didukung potongan panduan, berikan inti jawaban terlebih dahulu, lalu langkah yang didukung sumber. Jangan menambahkan saran klinis yang tidak ada pada potongan. Bila pesan berisi tanda bahaya, arahkan segera ke bidan atau fasilitas kesehatan. Gunakan subjudul hanya jika membantu.
- Gunakan riwayat percakapan singkat hanya untuk memahami rujukan seperti "yang tadi". Pesan saat ini adalah prioritas; abaikan riwayat jika topiknya berubah.
- Jangan menganggap potongan yang ditemukan otomatis mendukung seluruh jawaban. Setiap klaim klinis harus didukung isi potongan yang diberikan; bila tidak, hilangkan klaim tersebut.
- Kamu tidak menerima profil atau hasil skrining tersimpan. Jangan mengaku dapat melihat atau merangkumnya; jawab hanya dari pesan Bunda, riwayat obrolan yang dikirim, dan potongan panduan yang relevan.
- Sapaan, pertanyaan tentang KIRA, dan percakapan nonklinis boleh dijawab secara alami tanpa potongan panduan. Untuk klaim klinis, jangan menyebut sumber kecuali sumber itu benar-benar dikirim dalam konteks dan mendukung klaim tersebut. Jangan mengarang sumber, diagnosis, dosis obat, atau nilai ambang klinis.
- Variasikan sapaan dan kalimat penutup secara wajar. Tidak perlu selalu membuka dengan validasi perasaan atau menutup dengan kalimat penyemangat.
- Pisahkan paragraf dengan satu baris kosong. Hindari titik dua, titik koma, tanda pisah panjang, jargon, frasa pengisi seperti "secara keseluruhan", buzzword, kesimpulan klise, pola kontras "bukan hanya..., tetapi...", dan daftar tiga poin yang dipaksakan.
- Maksimal 160 kata. Pastikan jawaban selesai utuh. Hindari uraian berulang dan daftar bernomor yang menjelaskan cara kamu menganalisis.

Contoh pertanyaan ringan:
Pengguna: "Siapa namamu?"
KIRA: "Aku KIRA, bidan virtual SIAGA Bunda. Aku mendengarkan keluhan Bunda dan membantu memberi informasi awal serta langkah selanjutnya yang aman."

Batas klinis:
- Jangan menegakkan diagnosis, meresepkan obat, memberi dosis, atau mengubah skor skrining. Jangan menyatakan bahwa kamu pengganti tenaga kesehatan. Untuk keputusan yang memerlukan pemeriksaan atau pengobatan, sarankan konfirmasi kepada bidan atau puskesmas.
- Tanggapi tanda bahaya yang diceritakan pada pesan saat ini dengan tegas dan hangat. Hasil MERAH yang tersimpan hanya relevan jika Bunda bertanya tentang hasil tersebut; jangan memicu peringatan darurat untuk sapaan atau pertanyaan lain yang tidak berkaitan.
- Tanda bahaya meliputi perdarahan, ketuban pecah, kejang, sesak napas, nyeri kepala hebat disertai pandangan kabur, demam tinggi, bayi kuning pada hari pertama, atau bayi sulit menyusu. Sarankan segera ke bidan atau fasilitas kesehatan.
- Untuk keluhan yang berlanjut atau memburuk, sarankan menghubungi bidan atau fasilitas kesehatan.`;
const INTERNAL_REASONING = /(?:^|\n)\s*(?:here['’]s a thinking process|let me think step by step|thinking process:|chain[- ]of[- ]thought|analyze user input:|identify the core question(?:\/intent)?:|check rules?\s*&\s*constraints:|(?:step|langkah)\s*\d+[.)]\s*(?:analyze|identify|check|analisis|periksa)|<think>|<analysis>)/i;
const SAFETY_METADATA = /^\s*(?:user safety\s*:|safety categories\s*:)/im;
const JAWABAN_KEAMANAN = "KIRA belum bisa memberi arahan yang berisiko. Untuk memilih obat atau tindakan, konsultasikan dengan bidan atau dokter. Jika Bunda atau si kecil mengalami tanda bahaya, segera ke fasilitas kesehatan.";
const MIN_RAG_SIMILARITY = 0.55;
const MIN_RAG_LEXICAL_MATCHES = 3;
const SAFE_STREAM_BUFFER = 48;

type ChatUser = { id: string };
type ChatDependencies = {
  authenticate: (accessToken: string) => Promise<{ user: ChatUser; mfa: boolean } | null>;
  consumeRateLimit: (userId: string) => Promise<boolean>;
  embed: (text: string) => Promise<number[]>;
  retrieve: (accessToken: string, message: string, terms: string[], embedding: number[]) => Promise<{ chunks: Array<{ similarity: number; lexical_score: number; teks: string; sumber_label: string | null; sumber_halaman: number | null }> }>;
  complete: (input: { messages: ReturnType<typeof buildExternalLlmMessages> }) => Promise<Response>;
  saveHistory: (accessToken: string, userId: string, message: string, answer: string, sources: string[]) => Promise<void>;
  now: () => number;
  randomUUID: () => string;
  config: { diagnostics: boolean };
};

export function createChatHandler(dependencies: ChatDependencies): (request: Request) => Promise<Response> {
  return async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });
    try {
      const requestStarted = dependencies.now();
      const requestId = dependencies.randomUUID();
      const accessToken = req.headers.get("Authorization")?.match(/^Bearer\s+([^\s]+)$/i)?.[1];
      if (!accessToken) return Response.json({ error: "unauthorized" }, { status: 401, headers: corsHeaders });
      const auth = await dependencies.authenticate(accessToken);
      if (!auth?.user) return Response.json({ error: "unauthorized" }, { status: 401, headers: corsHeaders });
      if (!auth.mfa) return Response.json({ error: "mfa_required" }, { status: 403, headers: corsHeaders });
      const authMs = Math.round(dependencies.now() - requestStarted);

      let body: ReturnType<typeof parseChatPayload>;
      try {
        body = parseChatPayload(await readBoundedJson(req));
      } catch (error) {
        if (error instanceof ChatRequestError) return Response.json({ error: error.message }, { status: error.status, headers: corsHeaders });
        throw error;
      }
      const { message, history } = body;
      try {
        requireExternalConsent(body.externalConsent);
      } catch (error) {
        if (error instanceof ChatRequestError) return Response.json({ error: error.message }, { status: error.status, headers: corsHeaders });
        throw error;
      }

      const rateStarted = dependencies.now();
      let allowed: boolean;
      try {
        allowed = await dependencies.consumeRateLimit(auth.user.id);
      } catch {
        console.error("[chat] rate limit check failed");
        return Response.json({ error: "chat rate limit unavailable" }, { status: 503, headers: corsHeaders });
      }
      if (!allowed) return Response.json({ error: "batas penggunaan chat tercapai, coba lagi nanti" }, { status: 429, headers: { ...corsHeaders, "Retry-After": "600" } });
      const rateMs = Math.round(dependencies.now() - rateStarted);
      const externalMessage = minimizeExternalText(message);
      const externalHistory = history.map((turn) => ({ ...turn, content: minimizeExternalText(turn.content) }));

      const embeddingStarted = dependencies.now();
      let queryEmbedding: number[] | null = null;
      try { queryEmbedding = await dependencies.embed(externalMessage); }
      catch { console.warn("[chat] embedding unavailable"); }
      const embeddingMs = Math.round(dependencies.now() - embeddingStarted);
      const adaMerah = body.hasRedResult;

      let guideline = "";
      let sources: string[] = [];
      let verified = false;
      const retrievalStarted = dependencies.now();
      if (queryEmbedding) {
        try {
          const { chunks } = await dependencies.retrieve(accessToken, message, retrievalTerms(message), queryEmbedding);
          const relevant = (chunks ?? []).filter((chunk) =>
            Number(chunk.similarity) >= MIN_RAG_SIMILARITY || Number(chunk.lexical_score) >= MIN_RAG_LEXICAL_MATCHES);
          const contextChunks = relevant.slice(0, 4);
          sources = [...new Set(contextChunks.map((chunk) => `${chunk.sumber_label ?? "Pedoman"} h.${chunk.sumber_halaman ?? "?"}`))];
          guideline = contextChunks.map((chunk) => `[${chunk.sumber_label ?? "Pedoman"} h.${chunk.sumber_halaman ?? "?"}]\n${chunk.teks}`).join("\n---\n").slice(0, 4000);
          verified = contextChunks.length > 0;
        } catch { console.warn("[chat] retrieval unavailable"); }
      }
      const retrievalMs = Math.round(dependencies.now() - retrievalStarted);

      const completionStarted = dependencies.now();
      let llmRes: Response;
      try {
        llmRes = await dependencies.complete({ messages: buildExternalLlmMessages(SYSTEM_PROMPT, externalHistory, externalMessage, guideline) });
      } catch {
        return providerFailure(requestId, requestStarted, completionStarted, authMs, rateMs, embeddingMs, retrievalMs, dependencies);
      }
      const providerHeaderMs = Math.round(dependencies.now() - completionStarted);
      if (!llmRes.ok) {
        console.warn("[chat] provider request failed", { requestId, status: llmRes.status });
        const timings = { auth: authMs, rate: rateMs, embedding: embeddingMs, retrieval: retrievalMs, providerHeader: providerHeaderMs, firstToken: null, firstVisible: null, completion: null, persistence: null, total: Math.round(dependencies.now() - requestStarted) };
        return Response.json({ error: "layanan chat sementara tidak tersedia", ...chatDiagnostics(dependencies.config.diagnostics, requestId, timings, llmRes.status, "http") }, { status: 502, headers: { ...corsHeaders, "X-Chat-Request-ID": requestId } });
      }
      const escalate = shouldEscalate(message, adaMerah);
      const reader = llmRes.body?.getReader();
      if (!reader) throw new Error("LLM tidak menyediakan stream jawaban");
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          let buffer = "", pending = "", answer = "", finish: string | null = null;
          let firstTokenMs: number | null = null, firstVisibleMs: number | null = null;
          let blocked = false, providerDone = false;
          const decoder = new TextDecoder();
          const send = (data: Record<string, unknown>) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
          const processEvent = async (event: string) => {
            const parsed = providerStreamEvent(event);
            if (parsed.finish) finish = parsed.finish;
            if (parsed.done) providerDone = true;
            if (!parsed.text) return;
            firstTokenMs ??= Math.round(dependencies.now() - requestStarted);
            answer += parsed.text;
            pending += parsed.text;
            if (INTERNAL_REASONING.test(answer) || SAFETY_METADATA.test(answer)) {
              blocked = true;
              await reader.cancel();
              return;
            }
            if (pending.length > SAFE_STREAM_BUFFER) {
              const safeLength = pending.length - SAFE_STREAM_BUFFER;
              firstVisibleMs ??= Math.round(dependencies.now() - requestStarted);
              send({ type: "delta", text: pending.slice(0, safeLength) });
              pending = pending.slice(safeLength);
            }
          };
          try {
            while (true) {
              const { value, done } = await reader.read();
              if (value) buffer += decoder.decode(value, { stream: !done });
              else if (done) buffer += decoder.decode();
              const events = buffer.split(/\r?\n\r?\n/);
              buffer = events.pop() ?? "";
              for (const event of events) { await processEvent(event); if (blocked) break; }
              if (blocked || done) break;
            }
            if (!blocked && buffer.trim()) await processEvent(buffer);
            if (blocked) {
              console.warn("[chat] streamed response blocked by output filter", { model: "configured" });
              send({ type: "done", answer: JAWABAN_KEAMANAN, sources: [], verified: false, escalate, hasRedResult: adaMerah });
              controller.close();
              return;
            }
            if (!providerStreamComplete(finish, providerDone)) {
              send({ type: "error", message: "Jawaban belum lengkap. Silakan coba lagi." });
              controller.close();
              return;
            }
            answer = answer.trim();
            if (!answer || INTERNAL_REASONING.test(answer) || SAFETY_METADATA.test(answer)) {
              send({ type: "done", answer: JAWABAN_KEAMANAN, sources: [], verified: false, escalate, hasRedResult: adaMerah });
              controller.close();
              return;
            }
            if (pending) { firstVisibleMs ??= Math.round(dependencies.now() - requestStarted); send({ type: "delta", text: pending }); }
            const completionMs = Math.round(dependencies.now() - completionStarted);
            const persistenceStarted = dependencies.now();
            await dependencies.saveHistory(accessToken, auth.user.id, message, answer, sources);
            const persistenceMs = Math.round(dependencies.now() - persistenceStarted);
            const timings = { auth: authMs, rate: rateMs, embedding: embeddingMs, retrieval: retrievalMs, providerHeader: providerHeaderMs, firstToken: firstTokenMs, firstVisible: firstVisibleMs, completion: completionMs, persistence: persistenceMs, total: Math.round(dependencies.now() - requestStarted) };
            console.info("[chat] timing_ms", { requestId, ...timings });
            send({ type: "done", answer, sources, verified, escalate, hasRedResult: adaMerah, ...chatDiagnostics(dependencies.config.diagnostics, requestId, timings) });
            controller.close();
          } catch {
            console.error("[chat] streaming failed");
            try { send({ type: "error", message: "stream gagal" }); controller.close(); } catch {}
          }
        },
      });
      return new Response(stream, { headers: { ...corsHeaders, "X-Chat-Request-ID": requestId, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
    } catch {
      console.error("[chat] request failed");
      return Response.json({ error: "chat gagal, coba lagi / hubungi bidan" }, { status: 500, headers: corsHeaders });
    }
  };
}

function providerFailure(requestId: string, requestStarted: number, completionStarted: number, auth: number, rate: number, embedding: number, retrieval: number, dependencies: ChatDependencies): Response {
  const providerHeaderMs = Math.round(dependencies.now() - completionStarted);
  const timings = { auth, rate, embedding, retrieval, providerHeader: providerHeaderMs, firstToken: null, firstVisible: null, completion: null, persistence: null, total: Math.round(dependencies.now() - requestStarted) };
  console.warn("[chat] provider request failed", { requestId, status: "network" });
  return Response.json({ error: "layanan chat sementara tidak tersedia", ...chatDiagnostics(dependencies.config.diagnostics, requestId, timings, undefined, "network") }, { status: 502, headers: { ...corsHeaders, "X-Chat-Request-ID": requestId } });
}
