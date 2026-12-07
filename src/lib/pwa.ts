type InstallPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallState = {
  installed: boolean;
  prompt: InstallPromptEvent | null;
};

const standalone = window.matchMedia("(display-mode: standalone)");
const listeners = new Set<() => void>();
let state: InstallState = {
  installed: standalone.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true,
  prompt: null,
};

function update(next: InstallState) {
  state = next;
  listeners.forEach((listener) => listener());
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  if (!state.installed) update({ installed: false, prompt: event as InstallPromptEvent });
});

window.addEventListener("appinstalled", () => update({ installed: true, prompt: null }));
standalone.addEventListener("change", (event) => update({
  installed: event.matches,
  prompt: null,
}));

export function subscribeToInstall(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getInstallState() {
  return state;
}

export async function promptForInstall() {
  const prompt = state.prompt;
  if (!prompt) return false;
  update({ ...state, prompt: null });
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  if (outcome === "accepted") update({ installed: true, prompt: null });
  return true;
}
