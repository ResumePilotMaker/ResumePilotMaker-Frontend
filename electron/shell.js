// Renderer-side script for the Milestone 2 placeholder page.
//
// Runs in the sandboxed renderer, so it has no Node access at all: the only
// privileged thing it can do is call the methods the preload exposed. If the
// bridge were missing or broken this script would fail visibly here.
const statusEl = document.getElementById("bridge-status");
const detailsEl = document.getElementById("bridge-details");

const renderRow = (label, value) => {
  const term = document.createElement("dt");
  term.textContent = label;
  const description = document.createElement("dd");
  description.textContent = value;
  detailsEl.append(term, description);
};

const loadInfo = async () => {
  const api = window.resumePilotDesktop;
  if (!api?.app?.getInfo) {
    statusEl.textContent = "Bridge unavailable";
    statusEl.dataset.state = "error";
    return;
  }

  try {
    const info = await api.app.getInfo();
    statusEl.textContent = "Bridge connected (IPC round trip OK)";
    statusEl.dataset.state = "ok";
    renderRow("App", `${info.name} v${info.version}`);
    renderRow("Platform", info.platform);
    renderRow("Electron", info.versions.electron);
    renderRow("Chromium", info.versions.chrome);
    renderRow("Node (main process)", info.versions.node);
    renderRow("Packaged", String(info.isPackaged));
  } catch (error) {
    statusEl.textContent = `Bridge call failed: ${error?.message ?? error}`;
    statusEl.dataset.state = "error";
  }
};

loadInfo();
