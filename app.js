// AuroraX Paste — configure your Supabase project in the two values below.
const SUPABASE_URL = "https://xbyauhlrsswqcutpfxel.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_sfXFfnAefSLqPvkBwMgpKA_BvT_ZEQZ";
const BUCKET = "aurorax-pastes";
const MAX_FILE_BYTES = 20 * 1024 * 1024;

const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_URL.includes("YOUR_") && !SUPABASE_ANON_KEY.includes("YOUR_");
const client = configured ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const form = document.querySelector("#paste-form");
const textPanel = document.querySelector("#text-panel");
const filePanel = document.querySelector("#file-panel");
const tabs = [...document.querySelectorAll(".tab")];
const fileInput = document.querySelector("#file-input");
const fileName = document.querySelector("#file-name");
const sizeInfo = document.querySelector("#size-info");
const submitBtn = document.querySelector("#submit-btn");
const result = document.querySelector("#result");
let mode = "text";

tabs.forEach(tab => tab.addEventListener("click", () => {
  mode = tab.dataset.mode;
  tabs.forEach(t => t.classList.toggle("active", t === tab));
  textPanel.classList.toggle("hidden", mode !== "text");
  filePanel.classList.toggle("hidden", mode !== "file");
  sizeInfo.textContent = mode === "text" ? `${document.querySelector("#paste-content").value.length} characters` : "Maximum file size: 20 MB";
}));
document.querySelector("#paste-content").addEventListener("input", e => sizeInfo.textContent = `${e.target.value.length} characters`);
fileInput.addEventListener("change", () => {
  const f = fileInput.files[0];
  fileName.textContent = f ? `${f.name} · ${formatBytes(f.size)}` : "No file selected";
});

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
function safeName(name) {
  return name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90) || "upload";
}
function showResult(title, rawUrl, shareUrl) {
  result.classList.remove("hidden");
  result.innerHTML = `<h3>✓ ${title}</h3><p>Your link is ready. Anyone with the link can access it.</p>
    <div class="url-row"><input aria-label="Share link" readonly value="${shareUrl}"><button type="button" data-copy="share">Copy link</button></div>
    <div class="url-row"><input aria-label="Raw link" readonly value="${rawUrl}"><button type="button" data-copy="raw">Copy raw</button></div>`;
  result.querySelector('[data-copy="share"]').onclick = () => copy(shareUrl);
  result.querySelector('[data-copy="raw"]').onclick = () => copy(rawUrl);
  result.scrollIntoView({behavior:"smooth",block:"nearest"});
}
async function copy(value) {
  try { await navigator.clipboard.writeText(value); }
  catch { const el=document.createElement("textarea");el.value=value;document.body.append(el);el.select();document.execCommand("copy");el.remove(); }
}
form.addEventListener("submit", async e => {
  e.preventDefault();
  result.classList.add("hidden");
  if (!client) {
    alert("Setup needed: add your Supabase Project URL and anon public key in app.js, then follow README.md.");
    return;
  }
  let file, body, contentType, displayName, extension;
  const title = document.querySelector("#paste-title").value.trim();
  if (mode === "text") {
    body = document.querySelector("#paste-content").value;
    if (!body.trim()) return alert("Please enter some text or code first.");
    const lang = document.querySelector("#paste-language").value;
    extension = ({lua:"lua",luau:"luau",javascript:"js",python:"py",json:"json",html:"html",css:"css",text:"txt",other:"txt"})[lang];
    displayName = safeName(title || `aurorax-paste.${extension}`);
    if (!displayName.includes(".")) displayName += `.${extension}`;
    file = new Blob([body], {type:"text/plain;charset=utf-8"});
    contentType = "text/plain";
  } else {
    file = fileInput.files[0];
    if (!file) return alert("Choose a file to upload.");
    if (file.size > MAX_FILE_BYTES) return alert("That file is larger than the 20 MB limit.");
    displayName = safeName(file.name);
    contentType = file.type || "application/octet-stream";
  }
  submitBtn.disabled = true;
  submitBtn.textContent = "Uploading…";
  try {
    const id = crypto.randomUUID();
    const path = `${id}/${displayName}`;
    const {error} = await client.storage.from(BUCKET).upload(path, file, {contentType, upsert:false, cacheControl:"3600"});
    if (error) throw error;
    const {data} = client.storage.from(BUCKET).getPublicUrl(path);
    const rawUrl = data.publicUrl;
    const shareUrl = `${location.origin}${location.pathname}?paste=${encodeURIComponent(path)}`;
    showResult("Upload complete", rawUrl, shareUrl);
    form.reset();
    fileName.textContent = "No file selected";
    sizeInfo.textContent = "0 characters";
  } catch (err) {
    console.error(err);
    alert(`Upload failed: ${err.message || "Unknown error"}`);
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Create paste <span>↗</span>';
  }
});

// Open a shared paste/file directly from its public storage path.
(async function openShared() {
  const path = new URLSearchParams(location.search).get("paste");
  if (!path || !client) return;
  const {data} = client.storage.from(BUCKET).getPublicUrl(path);
  const link = document.createElement("a");
  link.href = data.publicUrl; link.textContent = "Open shared file"; link.target = "_blank"; link.rel = "noreferrer";
  const panel = document.createElement("section");
  panel.className = "result-card"; panel.innerHTML = "<h3>Shared AuroraX file</h3><p>Open or download the original file using this direct link.</p>";
  panel.append(link); document.querySelector("main").prepend(panel);
})();
