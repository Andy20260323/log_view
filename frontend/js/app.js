const selectEl = document.getElementById("log-select");
const metaEl = document.getElementById("log-meta");
const statusEl = document.getElementById("status");
const viewEl = document.getElementById("log-view");

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function setStatus(msg, isError) {
  statusEl.textContent = msg;
  statusEl.classList.toggle("error", Boolean(isError));
}

async function loadLogList() {
  selectEl.disabled = true;
  selectEl.innerHTML = "";
  setStatus("正在获取日志列表…", false);
  viewEl.hidden = true;
  metaEl.hidden = true;

  const res = await fetch("/api/logs");
  if (!res.ok) {
    setStatus(`无法加载列表：HTTP ${res.status}`, true);
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "（加载失败）";
    selectEl.appendChild(opt);
    return;
  }

  const data = await res.json();
  const logs = data.logs || [];

  if (logs.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "（logs 目录下暂无文件）";
    selectEl.appendChild(opt);
    setStatus("未找到日志文件。", false);
    return;
  }

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "请选择…";
  selectEl.appendChild(placeholder);

  for (const item of logs) {
    const opt = document.createElement("option");
    opt.value = item.name;
    opt.textContent = `${item.name} (${formatSize(item.size)})`;
    selectEl.appendChild(opt);
  }

  selectEl.disabled = false;
  setStatus("", false);
}

async function loadLogContent(name) {
  if (!name) {
    viewEl.hidden = true;
    metaEl.hidden = true;
    setStatus("", false);
    return;
  }

  setStatus(`正在加载「${name}」…`, false);
  viewEl.hidden = true;
  metaEl.hidden = true;

  const res = await fetch(`/api/logs/${encodeURIComponent(name)}`);
  const data = await res.json().catch(() => ({}));

  if (res.status === 413) {
    setStatus(data.message || "文件过大", true);
    return;
  }

  if (!res.ok) {
    setStatus(data.message || `读取失败：HTTP ${res.status}`, true);
    return;
  }

  viewEl.textContent = data.content ?? "";
  viewEl.hidden = false;
  metaEl.textContent = `大小 ${formatSize(data.size ?? 0)}`;
  metaEl.hidden = false;
  setStatus("", false);
}

selectEl.addEventListener("change", () => {
  loadLogContent(selectEl.value);
});

loadLogList().catch(() => {
  setStatus("网络错误，请确认后端已启动。", true);
  selectEl.innerHTML = "";
  const opt = document.createElement("option");
  opt.value = "";
  opt.textContent = "（无法连接）";
  selectEl.appendChild(opt);
});
