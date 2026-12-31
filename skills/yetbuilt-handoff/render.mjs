import { readFileSync, writeFileSync } from 'node:fs';
const [, , input, output] = process.argv;
if (!input || !output) throw Error('Usage: node render.mjs input.yb output.html');
const { format, project, viewer } = JSON.parse(readFileSync(input, 'utf8'));
if (format !== 'yetbuilt/1' || !Array.isArray(project?.scenes) ||
    !Array.isArray(viewer) || viewer.length !== 2 || viewer.some(part => typeof part !== 'string')) {
  throw Error('Expected a YetBuilt v1 project with a portable viewer.');
}
const ids = new Set(project.scenes.map(scene => scene.id));
if (!ids.has(project.startSceneId) || ids.size !== project.scenes.length) throw Error('Invalid scene IDs.');
for (const scene of project.scenes) {
  for (const area of scene.regions) {
    if ([area.targetSceneId,area.revealSceneId].some(id=>id&&!ids.has(id))) throw Error('Unknown destination in ' + scene.title);
  }
}
const data = JSON.stringify(project).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
writeFileSync(output, viewer[0] + data + viewer[1], {flag: 'wx'});
