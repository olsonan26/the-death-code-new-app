import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ─── ENV ──────────────────────────────────────────────────────
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SVC_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const G_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID") ?? "";
const G_CLIENT_SECRET = Deno.env.get("GOOGLE_CLIENT_SECRET") ?? "";
const G_REFRESH_TOKEN = Deno.env.get("GOOGLE_REFRESH_TOKEN") ?? "";
const G_FOLDER_ID = Deno.env.get("GOOGLE_DRIVE_FOLDER_ID") ?? "";
const SYNC_SECRET = Deno.env.get("SYNC_SECRET") ?? "";

const supabase = createClient(SUPABASE_URL, SUPABASE_SVC_KEY);

// ─── CORS ─────────────────────────────────────────────────────
const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, content-type, x-sync-secret",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
};

// ─── GOOGLE AUTH ──────────────────────────────────────────────
async function getAccessToken(): Promise<string> {
    const res = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            client_id: G_CLIENT_ID,
            client_secret: G_CLIENT_SECRET,
            refresh_token: G_REFRESH_TOKEN,
            grant_type: "refresh_token",
        }),
    });
    const d = await res.json();
    if (!d.access_token) throw new Error("Google auth failed: " + JSON.stringify(d));
    return d.access_token;
}

// ─── DRIVE: LIST DOCS ─────────────────────────────────────────
async function listDocs(token: string): Promise<Array<{ id: string; name: string }>> {
    const q = encodeURIComponent(
        `'${G_FOLDER_ID}' in parents and mimeType='application/vnd.google-apps.document' and trashed=false`
    );
    const res = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=100`,
        { headers: { Authorization: `Bearer ${token}` } }
    );
    const d = await res.json();
    if (d.error) throw new Error("Drive: " + d.error.message);
    return d.files ?? [];
}

// ─── DOCS: FETCH CONTENT ──────────────────────────────────────
async function fetchDoc(token: string, id: string): Promise<any> {
    const res = await fetch(`https://docs.googleapis.com/v1/documents/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    const d = await res.json();
    if (d.error) throw new Error("Docs: " + d.error.message);
    return d;
}

// ─── HTML CONVERTER ───────────────────────────────────────────
function esc(s: string) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function slugify(s: string) {
    return s.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-").replace(/-+/g, "-");
}

function textRunToHtml(r: any): string {
    let t = (r.content ?? "").replace(/\n$/, "");
    if (!t) return "";
    t = esc(t);
    const s = r.textStyle ?? {};
    if (s.link?.url) t = `<a href="${esc(s.link.url)}" target="_blank" rel="noopener">${t}</a>`;
    if (s.bold) t = `<strong>${t}</strong>`;
    if (s.italic) t = `<em>${t}</em>`;
    if (s.underline && !s.link) t = `<u>${t}</u>`;
    if (s.strikethrough) t = `<s>${t}</s>`;
    if (s.baselineOffset === "SUPERSCRIPT") t = `<sup>${t}</sup>`;
    if (s.baselineOffset === "SUBSCRIPT") t = `<sub>${t}</sub>`;
    return t;
}

function elementsToHtml(els: any[], inlineObjs: any): string {
    let out = "";
    for (const el of els) {
        if (el.textRun) {
            out += textRunToHtml(el.textRun);
        } else if (el.inlineObjectElement) {
            const obj = inlineObjs[el.inlineObjectElement.inlineObjectId];
            const emb = obj?.inlineObjectProperties?.embeddedObject;
            if (emb?.imageProperties?.contentUri) {
                out += `<img src="${esc(emb.imageProperties.contentUri)}" alt="${esc(emb.description || emb.title || "")}" data-needs-copy="true" loading="lazy" class="blog-img">`;
            }
        }
    }
    return out;
}

function tableToHtml(table: any, inlineObjs: any): string {
    let h = `<div class="blog-table-wrap"><table class="blog-table"><tbody>`;
    for (const row of table.tableRows ?? []) {
        h += "<tr>";
        for (const cell of row.tableCells ?? []) {
            let c = "";
            for (const blk of cell.content ?? []) {
                if (blk.paragraph) c += elementsToHtml(blk.paragraph.elements ?? [], inlineObjs);
            }
            h += `<td>${c}</td>`;
        }
        h += "</tr>";
    }
    return h + "</tbody></table></div>";
}

function docToHtml(doc: any): { meta: Record<string, string>; html: string } {
    const content = doc.body?.content ?? [];
    const lists = doc.lists ?? {};
    const inlineObj = doc.inlineObjects ?? {};
    const meta: Record<string, string> = {};
    let pastMeta = false;
    let html = "";
    let listId: string | null = null;
    let listOl = false;

    function closeList() {
        if (listId !== null) { html += listOl ? "</ol>\n" : "</ul>\n"; listId = null; }
    }

    for (const blk of content) {
        if (blk.sectionBreak) continue;
        if (blk.table) { closeList(); html += tableToHtml(blk.table, inlineObj); pastMeta = true; continue; }
        if (!blk.paragraph) continue;

        const para = blk.paragraph;
        const els = para.elements ?? [];
        const plain = els.map((e: any) => e.textRun?.content ?? "").join("").replace(/\n$/, "");
        const style = para.paragraphStyle?.namedStyleType ?? "NORMAL_TEXT";
        const bullet = para.bullet;

        // Metadata parsing
        if (!pastMeta) {
            const ci = plain.indexOf(":");
            if (ci > 0) {
                const k = plain.slice(0, ci).trim().toLowerCase();
                if (["title", "slug", "status", "excerpt", "cover"].includes(k)) {
                    meta[k] = plain.slice(ci + 1).trim();
                    continue;
                }
            }
            if (plain.trim() === "---" || plain.trim() === "—") { pastMeta = true; continue; }
            if (Object.keys(meta).length > 0) pastMeta = true;
        }
        pastMeta = true;

        const inner = elementsToHtml(els, inlineObj);
        if (!inner.trim() && !bullet) { closeList(); continue; }

        if (bullet) {
            const lid = bullet.listId;
            const lvl = bullet.nestingLevel ?? 0;
            const glyph = lists[lid]?.listProperties?.nestingLevels?.[lvl]?.glyphType ?? "";
            const isOl = !["", "BULLET", "GLYPH_TYPE_UNSPECIFIED"].includes(glyph);
            if (listId !== lid) { closeList(); html += isOl ? "<ol>\n" : "<ul>\n"; listId = lid; listOl = isOl; }
            html += `<li${lvl > 0 ? ` style="margin-left:${lvl * 20}px"` : ""}>${inner}</li>\n`;
            continue;
        }

        closeList();
        const tag = { HEADING_1: "h2", HEADING_2: "h3", HEADING_3: "h4", HEADING_4: "h5", TITLE: "h2" }[style] ?? "p";
        html += `<${tag}>${inner}</${tag}>\n`;
    }
    closeList();

    if (!meta.title) meta.title = doc.title ?? "";
    if (!meta.slug) meta.slug = slugify(meta.title);
    if (!meta.status) meta.status = "draft";
    return { meta, html };
}

// ─── COPY IMAGES TO SUPABASE STORAGE ─────────────────────────
async function copyImages(html: string, slug: string, token: string): Promise<string> {
    const re = /<img([^>]*?)src="(https:\/\/[^"]*(?:googleusercontent|lh\d|docs\.google)[^"]*)"([^>]*?)>/g;
    const matches: Array<{ full: string; pre: string; url: string; post: string }> = [];
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) !== null) matches.push({ full: m[0], pre: m[1], url: m[2], post: m[3] });

    let out = html;
    for (let i = 0; i < matches.length; i++) {
        const { full, pre, url, post } = matches[i];
        try {
            const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
            if (!r.ok) continue;
            const buf = await r.arrayBuffer();
            const ct = r.headers.get("content-type") ?? "image/png";
            const ext = ct.split("/")[1]?.split(";")[0] ?? "png";
            const path = `blog/${slug}/img-${i}.${ext}`;
            await supabase.storage.from("blog-images").upload(path, buf, { contentType: ct, upsert: true });
            const { data: pu } = supabase.storage.from("blog-images").getPublicUrl(path);
            if (pu?.publicUrl) out = out.replace(full, `<img${pre}src="${pu.publicUrl}"${post}>`);
        } catch { /* keep original URL */ }
    }
    return out;
}

// ─── MAIN SYNC ────────────────────────────────────────────────
async function runSync() {
    const token = await getAccessToken();
    const files = await listDocs(token);
    const curIds = new Set(files.map(f => f.id));

    // Archive removed docs
    const { data: existing } = await supabase.from("blog_posts").select("id,google_doc_id").neq("status", "archived");
    let archived = 0;
    for (const p of existing ?? []) {
        if (!curIds.has(p.google_doc_id)) {
            await supabase.from("blog_posts").update({ status: "archived", updated_at: new Date().toISOString() }).eq("id", p.id);
            archived++;
        }
    }

    let synced = 0;
    const errors: string[] = [];

    for (const file of files) {
        try {
            const doc = await fetchDoc(token, file.id);
            const { meta, html } = docToHtml(doc);
            const slug = meta.slug || slugify(meta.title || file.name);
            const contentHtml = await copyImages(html, slug, token);
            const now = new Date().toISOString();
            const status = (meta.status || "draft").toLowerCase();

            const { data: ex } = await supabase.from("blog_posts").select("id,published_at").eq("google_doc_id", file.id).maybeSingle();

            const payload: any = {
                google_doc_id: file.id,
                title: meta.title || file.name,
                slug,
                excerpt: meta.excerpt || "",
                content_html: contentHtml,
                status,
                cover_image_url: meta.cover || null,
                updated_at: now,
            };
            if (status === "published" && !ex?.published_at) payload.published_at = now;

            if (ex) {
                await supabase.from("blog_posts").update(payload).eq("id", ex.id);
            } else {
                payload.created_at = now;
                await supabase.from("blog_posts").insert(payload);
            }
            synced++;
        } catch (e: any) {
            errors.push(`${file.name}: ${e.message}`);
        }
    }

    return { synced, archived, errors, timestamp: new Date().toISOString() };
}

// ─── HANDLER ──────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: CORS });

    const secret = req.headers.get("x-sync-secret");
    if (!SYNC_SECRET || secret !== SYNC_SECRET) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: CORS });
    }

    try {
        const result = await runSync();
        return new Response(JSON.stringify(result), { headers: CORS });
    } catch (e: any) {
        return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: CORS });
    }
});
