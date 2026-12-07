// 本番で使う部品（dependencies とその中身）のライセンス一覧を THIRD_PARTY_LICENSES.md に書き出す。
// 部品を追加・更新したら `npm run licenses` で作り直す。
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = execSync("npm ls --omit=dev --all --parseable", { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const seen = new Map();
for (const dir of out.split(/\r?\n/).filter(Boolean)) {
  if (path.resolve(dir) === path.resolve(root)) continue;
  const pj = path.join(dir, "package.json");
  if (!existsSync(pj)) continue;
  const p = JSON.parse(readFileSync(pj, "utf8"));
  const key = `${p.name}@${p.version}`;
  if (seen.has(key)) continue;
  let license = typeof p.license === "string" ? p.license : p.license?.type ?? (p.licenses ?? []).map((l) => l.type).join(" OR ");
  if (!license || /^SEE LICENSE/i.test(license)) {
    const head = ["LICENSE", "LICENSE.md", "LICENSE.txt"].map((f) => path.join(dir, f)).find(existsSync);
    const text = head ? readFileSync(head, "utf8").slice(0, 200) : "";
    license = /Affero/i.test(text) ? "AGPL-3.0" : license || "（記載なし）";
  }
  const repo = typeof p.repository === "string" ? p.repository : p.repository?.url ?? p.homepage ?? "";
  seen.set(key, { name: p.name, version: p.version, license, repo: repo.replace(/^git\+/, "").replace(/\.git$/, "") });
}

const rows = [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
const counts = {};
for (const r of rows) counts[r.license] = (counts[r.license] ?? 0) + 1;

let md = `# 使用している部品のライセンス一覧\n\n推し棚は AGPL-3.0-or-later で公開しています（LICENSE.md）。\n本番で使う部品（開発用の道具は除く）とそのライセンスは次のとおりです。\n\n`;
md += `## ライセンス別の数\n\n` + Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([l, n]) => `- ${l}: ${n}`).join("\n") + "\n\n";
md += `## ブラウザで読み込む AI モデル\n\n- 背景切り抜き：@imgly/background-removal が IMG.LY の配信サーバーから読み込む ISNet モデル（元の研究: https://github.com/xuebinqin/DIS 、IMG.LY の同梱一覧では MIT）\n\n`;
md += `## 部品一覧\n\n| 名前 | バージョン | ライセンス | 入手先 |\n| --- | --- | --- | --- |\n`;
md += rows.map((r) => `| ${r.name} | ${r.version} | ${r.license} | ${r.repo} |`).join("\n") + "\n";
writeFileSync(path.join(root, "THIRD_PARTY_LICENSES.md"), md);
console.log(`${rows.length} packages`, counts);
