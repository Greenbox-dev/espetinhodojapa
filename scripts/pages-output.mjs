import { copyFile, mkdir, readdir } from "node:fs/promises";

await copyFile("dist/index.html", "dist/404.html");

// GitHub Pages serves directory indexes directly when the user reloads a known route.
for (const file of await readdir("src/routes")) {
  if (!/^[a-z][a-z-]*\.tsx$/.test(file) || file === "index.tsx") continue;
  const directory = `dist/${file.slice(0, -4)}`;
  await mkdir(directory, { recursive: true });
  await copyFile("dist/index.html", `${directory}/index.html`);
}
