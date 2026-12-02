// Copy only the files that browsers need. The class roster never enters this directory.
import {cp, mkdir, readdir, readFile, writeFile} from "node:fs/promises";
import {join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(process.argv[2] === "--out" ? process.argv[3] : "_site");
await mkdir(out, {recursive:true});
if ((await readdir(out)).length) throw Error("Choose an empty output directory.");
for (const dir of ["","booking","menu","services","visit"]) {
  await mkdir(join(out,dir), {recursive:true});
  for (const name of await readdir(join(root,dir))) {
    if (!/^[a-z0-9-]+\.html$/.test(name)) continue;
    const html = await readFile(join(root,dir,name),"utf8");
    await writeFile(join(out,dir,name),html.replace(/<html\b/, '<html data-hosting="pages"'));
  }
}
for (const dir of ["css","js","img","media","audio","fonts","data","fragments"])
  await cp(join(root,dir), join(out,dir), {recursive:true});
await writeFile(join(out,".nojekyll"), "");
